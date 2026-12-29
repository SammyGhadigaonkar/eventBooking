import { Router } from 'express';
import { BOOKING_STATUS, EVENT_STATUS, PAYMENT_STATUS, ROLES } from '@eventpulse/shared';
import { User } from '../models/User.js';
import { Event } from '../models/Event.js';
import { EventSession } from '../models/EventSession.js';
import { Booking } from '../models/Booking.js';
import { Payment } from '../models/Payment.js';
import { AdminAuditLog } from '../models/AdminAuditLog.js';
import { env } from '../config/env.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { imageUpload } from '../middleware/upload.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/http.js';
import { buildMeta, parsePagination } from '../utils/helpers.js';

export const adminRouter = Router();
adminRouter.use(requireAuth, requireRole(ROLES.ADMIN));

adminRouter.get(
  '/dashboard/summary',
  asyncHandler(async (_req, res) => {
    const now = new Date();
    const [
      totalUsers,
      totalEvents,
      upcomingEventsCount,
      totalBookings,
      confirmedBookings,
      pendingBookings,
      revenueAgg,
      paymentStats,
      recentBookings,
      eventPerformance,
      revenueTrend,
    ] = await Promise.all([
      User.countDocuments({ deletedAt: null }),
      Event.countDocuments({ deletedAt: null }),
      EventSession.distinct('eventId', { deletedAt: null, startTime: { $gte: now } }).then((ids) => ids.length),
      Booking.countDocuments(),
      Booking.countDocuments({ status: BOOKING_STATUS.CONFIRMED }),
      Booking.countDocuments({ status: BOOKING_STATUS.PENDING_PAYMENT }),
      Payment.aggregate([
        { $match: { status: { $in: [PAYMENT_STATUS.SUCCEEDED, PAYMENT_STATUS.PARTIALLY_REFUNDED] } } },
        {
          $group: {
            _id: null,
            grossMinor: { $sum: '$amountMinor' },
            refundedMinor: { $sum: '$refundedMinor' },
          },
        },
      ]),
      Payment.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 }, amountMinor: { $sum: '$amountMinor' } } },
      ]),
      Booking.find()
        .populate('userId', 'name email')
        .populate('eventId', 'title slug')
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
      Booking.aggregate([
        { $match: { status: BOOKING_STATUS.CONFIRMED } },
        {
          $group: {
            _id: '$eventId',
            bookings: { $sum: 1 },
            revenueMinor: { $sum: '$totalMinor' },
            ticketsSold: { $sum: { $sum: '$items.quantity' } },
          },
        },
        { $sort: { revenueMinor: -1 } },
        { $limit: 6 },
        {
          $lookup: {
            from: 'events',
            localField: '_id',
            foreignField: '_id',
            as: 'event',
          },
        },
        { $unwind: '$event' },
        {
          $project: {
            _id: 1,
            title: '$event.title',
            slug: '$event.slug',
            bookings: 1,
            revenueMinor: 1,
            ticketsSold: 1,
          },
        },
      ]),
      Payment.aggregate([
        {
          $match: {
            status: { $in: [PAYMENT_STATUS.SUCCEEDED, PAYMENT_STATUS.PARTIALLY_REFUNDED] },
            createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            revenueMinor: { $sum: { $subtract: ['$amountMinor', '$refundedMinor'] } },
            payments: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const publishedEvents = await Event.countDocuments({ deletedAt: null, status: EVENT_STATUS.PUBLISHED });
    const grossRevenueMinor = revenueAgg[0]?.grossMinor || 0;
    const refundedMinor = revenueAgg[0]?.refundedMinor || 0;

    return sendSuccess(res, {
      kpis: {
        totalUsers,
        totalEvents,
        publishedEvents,
        upcomingEvents: upcomingEventsCount,
        totalBookings,
        confirmedBookings,
        pendingBookings,
        grossRevenueMinor,
        refundedMinor,
        netRevenueMinor: Math.max(0, grossRevenueMinor - refundedMinor),
      },
      paymentStats,
      recentBookings,
      eventPerformance,
      revenueTrend,
    });
  }),
);

adminRouter.get(
  '/audit-logs',
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query, ['createdAt']);
    const filter = {};
    if (req.query.entityType) filter.entityType = req.query.entityType;
    if (req.query.action) filter.action = req.query.action;

    const [items, total] = await Promise.all([
      AdminAuditLog.find(filter)
        .populate('adminUserId', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      AdminAuditLog.countDocuments(filter),
    ]);
    return sendSuccess(res, items, 200, buildMeta(page, limit, total));
  }),
);

adminRouter.post(
  '/uploads/image',
  imageUpload.single('image'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new ApiError(400, 'NO_FILE', 'Please attach an image file under the "image" field');
    }
    const url = `${env.PUBLIC_API_URL.replace(/\/$/, '')}/uploads/${req.file.filename}`;
    return sendSuccess(res, { filename: req.file.filename, url, size: req.file.size, mimetype: req.file.mimetype }, 201);
  }),
);
