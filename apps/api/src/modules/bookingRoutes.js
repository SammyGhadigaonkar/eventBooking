import { Router } from 'express';
import mongoose from 'mongoose';
import {
  createBookingSchema,
  cancelBookingSchema,
  adminUpdateBookingStatusSchema,
  computeBookingTotals,
  BOOKING_STATUS,
  EVENT_STATUS,
  ROLES,
  SESSION_STATUS,
  TICKET_STATUS,
} from '@eventpulse/shared';
import { Booking } from '../models/Booking.js';
import { Event } from '../models/Event.js';
import { EventSession } from '../models/EventSession.js';
import { TicketType } from '../models/TicketType.js';
import { Payment } from '../models/Payment.js';
import { Ticket } from '../models/Ticket.js';
import { env } from '../config/env.js';
import { withOptionalTransaction } from '../config/db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { bookingLimiter, validateBody } from '../middleware/common.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/http.js';
import { buildMeta, escapeRegex, generateCode, parsePagination } from '../utils/helpers.js';
import { reserveTicketItems, releaseReservedItems, releaseSoldItems } from '../services/inventoryService.js';
import { logAdminAction } from '../services/auditService.js';

export const bookingRouter = Router();
bookingRouter.use(requireAuth);

bookingRouter.post(
  '/',
  bookingLimiter,
  validateBody(createBookingSchema),
  asyncHandler(async (req, res) => {
    const idempotencyKey =
      req.headers['idempotency-key']?.toString().trim() || req.validatedBody.idempotencyKey || undefined;

    if (idempotencyKey) {
      const existing = await Booking.findOne({ idempotencyKey, userId: req.user._id }).lean();
      if (existing) {
        return sendSuccess(res, existing, 200);
      }
    }

    const { sessionId, items } = req.validatedBody;
    const evtSession = await EventSession.findOne({ _id: sessionId, deletedAt: null }).lean();
    if (!evtSession) throw new ApiError(404, 'SESSION_NOT_FOUND', 'Event session not found');
    if (evtSession.status !== SESSION_STATUS.OPEN) {
      throw new ApiError(409, 'SESSION_NOT_OPEN', 'This session is not open for booking');
    }

    const event = await Event.findOne({ _id: evtSession.eventId, deletedAt: null }).lean();
    if (!event || event.status !== EVENT_STATUS.PUBLISHED) {
      throw new ApiError(404, 'EVENT_NOT_AVAILABLE', 'This event is not available for booking');
    }

    // Deduplicate same ticketTypeId quantities
    const mergedMap = new Map();
    for (const item of items) {
      mergedMap.set(item.ticketTypeId, (mergedMap.get(item.ticketTypeId) || 0) + item.quantity);
    }
    const normalizedReqItems = [...mergedMap.entries()].map(([ticketTypeId, quantity]) => ({
      ticketTypeId,
      quantity,
    }));

    // Verify ticket types belong to this session and respect maxPerBooking
    const ttDocs = await TicketType.find({
      _id: { $in: normalizedReqItems.map((i) => i.ticketTypeId) },
      sessionId: evtSession._id,
      isActive: true,
    }).lean();

    if (ttDocs.length !== normalizedReqItems.length) {
      throw new ApiError(400, 'INVALID_TICKET_TYPE', 'One or more ticket types do not belong to this session');
    }

    const ttById = new Map(ttDocs.map((t) => [String(t._id), t]));
    for (const item of normalizedReqItems) {
      const tt = ttById.get(item.ticketTypeId);
      if (item.quantity > tt.maxPerBooking) {
        throw new ApiError(
          400,
          'MAX_PER_BOOKING_EXCEEDED',
          `Maximum ${tt.maxPerBooking} ticket(s) allowed per booking for "${tt.name}".`,
        );
      }
    }

    let createdBooking;
    await withOptionalTransaction(async (txSession) => {
      const reserved = await reserveTicketItems(normalizedReqItems, txSession);

      // Authoritative pricing computed strictly on backend from DB prices
      const totals = computeBookingTotals({
        items: reserved.map((r) => ({
          ticketTypeId: r.ticketType._id,
          name: r.ticketType.name,
          quantity: r.quantity,
          unitPriceMinor: r.ticketType.priceMinor,
        })),
        convenienceFeePercent: env.CONVENIENCE_FEE_PERCENT,
        taxPercent: env.TAX_PERCENT,
        currency: reserved[0].ticketType.currency || env.DEFAULT_CURRENCY,
      });

      const expiresAt = new Date(Date.now() + env.BOOKING_HOLD_MINUTES * 60 * 1000);
      const doc = {
        bookingCode: generateCode('BKG'),
        userId: req.user._id,
        eventId: event._id,
        sessionId: evtSession._id,
        items: totals.items,
        subtotalMinor: totals.subtotalMinor,
        feeMinor: totals.feeMinor,
        taxMinor: totals.taxMinor,
        totalMinor: totals.totalMinor,
        currency: totals.currency,
        status: BOOKING_STATUS.PENDING_PAYMENT,
        ...(idempotencyKey ? { idempotencyKey } : {}),
        expiresAt,
      };

      const [saved] = await Booking.create([doc], txSession ? { session: txSession } : undefined);
      createdBooking = saved;
    });

    return sendSuccess(res, createdBooking, 201);
  }),
);

bookingRouter.get(
  '/me',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort } = parsePagination(req.query, ['createdAt', 'totalMinor', 'status']);
    const filter = { userId: req.user._id };
    if (req.query.status && Object.values(BOOKING_STATUS).includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const [bookings, total] = await Promise.all([
      Booking.find(filter)
        .populate('eventId', 'title slug images mode')
        .populate('sessionId', 'label startTime endTime')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Booking.countDocuments(filter),
    ]);

    return sendSuccess(res, bookings, 200, buildMeta(page, limit, total));
  }),
);

bookingRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.params.id)
      .populate({
        path: 'eventId',
        select: 'title slug images mode onlineUrl locationId categoryId',
        populate: [
          { path: 'locationId', select: 'name venueName addressLine city state mapUrl' },
          { path: 'categoryId', select: 'name slug' },
        ],
      })
      .populate('sessionId', 'label startTime endTime status')
      .populate('userId', 'name email phone')
      .lean();

    if (!booking) throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
    const isOwner = String(booking.userId._id) === String(req.user._id);
    if (!isOwner && req.user.role !== ROLES.ADMIN) {
      throw new ApiError(403, 'FORBIDDEN', 'You do not have access to this booking');
    }

    const [payment, tickets] = await Promise.all([
      Payment.findOne({ bookingId: booking._id }).lean(),
      Ticket.find({ bookingId: booking._id }).lean(),
    ]);

    return sendSuccess(res, { ...booking, payment, tickets });
  }),
);

bookingRouter.post(
  '/:id/cancel',
  validateBody(cancelBookingSchema),
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.params.id);
    if (!booking) throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Booking not found');

    const isOwner = String(booking.userId) === String(req.user._id);
    if (!isOwner && req.user.role !== ROLES.ADMIN) {
      throw new ApiError(403, 'FORBIDDEN', 'You cannot cancel this booking');
    }

    if ([BOOKING_STATUS.CANCELLED, BOOKING_STATUS.EXPIRED, BOOKING_STATUS.REFUNDED].includes(booking.status)) {
      throw new ApiError(409, 'INVALID_TRANSITION', `Booking is already ${booking.status}`);
    }

    const wasConfirmed = booking.status === BOOKING_STATUS.CONFIRMED;
    const wasPending = booking.status === BOOKING_STATUS.PENDING_PAYMENT;

    booking.status = BOOKING_STATUS.CANCELLED;
    booking.cancelledAt = new Date();
    booking.cancelReason = req.validatedBody.reason;

    if (!booking.inventoryReleased) {
      if (wasPending) await releaseReservedItems(booking.items);
      if (wasConfirmed) await releaseSoldItems(booking.items);
      booking.inventoryReleased = true;
    }

    await booking.save();

    if (wasConfirmed) {
      await Ticket.updateMany({ bookingId: booking._id }, { $set: { status: TICKET_STATUS.CANCELLED } });
    }

    if (req.user.role === ROLES.ADMIN) {
      await logAdminAction({
        adminUserId: req.user._id,
        action: 'CANCEL_BOOKING',
        entityType: 'Booking',
        entityId: booking._id,
        metadata: { bookingCode: booking.bookingCode, reason: booking.cancelReason },
      });
    }

    return sendSuccess(res, booking);
  }),
);

// --- Admin Booking Management ---
export const adminBookingRouter = Router();
adminBookingRouter.use(requireAuth, requireRole(ROLES.ADMIN));

adminBookingRouter.get(
  '/bookings',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort, search } = parsePagination(req.query, ['createdAt', 'totalMinor', 'status']);
    const filter = {};
    if (search) filter.bookingCode = new RegExp(escapeRegex(search), 'i');
    if (req.query.status && Object.values(BOOKING_STATUS).includes(req.query.status)) filter.status = req.query.status;
    if (req.query.eventId && mongoose.isValidObjectId(req.query.eventId)) filter.eventId = req.query.eventId;

    const [items, total] = await Promise.all([
      Booking.find(filter)
        .populate('userId', 'name email')
        .populate('eventId', 'title slug')
        .populate('sessionId', 'label startTime')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Booking.countDocuments(filter),
    ]);
    return sendSuccess(res, items, 200, buildMeta(page, limit, total));
  }),
);

adminBookingRouter.get(
  '/events/:eventId/bookings',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort } = parsePagination(req.query, ['createdAt', 'totalMinor', 'status']);
    const filter = { eventId: req.params.eventId };
    const [items, total] = await Promise.all([
      Booking.find(filter)
        .populate('userId', 'name email')
        .populate('sessionId', 'label startTime')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Booking.countDocuments(filter),
    ]);
    return sendSuccess(res, items, 200, buildMeta(page, limit, total));
  }),
);

adminBookingRouter.patch(
  '/bookings/:id/status',
  validateBody(adminUpdateBookingStatusSchema),
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.params.id);
    if (!booking) throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Booking not found');

    const nextStatus = req.validatedBody.status;
    if (nextStatus === BOOKING_STATUS.CANCELLED && !booking.inventoryReleased) {
      if (booking.status === BOOKING_STATUS.PENDING_PAYMENT) await releaseReservedItems(booking.items);
      if (booking.status === BOOKING_STATUS.CONFIRMED) await releaseSoldItems(booking.items);
      booking.inventoryReleased = true;
      booking.cancelledAt = new Date();
      booking.cancelReason = req.validatedBody.reason || 'Cancelled by admin';
      await Ticket.updateMany({ bookingId: booking._id }, { $set: { status: TICKET_STATUS.CANCELLED } });
    }

    booking.status = nextStatus;
    await booking.save();

    await logAdminAction({
      adminUserId: req.user._id,
      action: 'UPDATE_BOOKING_STATUS',
      entityType: 'Booking',
      entityId: booking._id,
      metadata: { bookingCode: booking.bookingCode, status: nextStatus, reason: req.validatedBody.reason },
    });
    return sendSuccess(res, booking);
  }),
);
