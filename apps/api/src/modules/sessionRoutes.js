import { Router } from 'express';
import mongoose from 'mongoose';
import { sessionSchema, ticketTypeSchema, ROLES } from '@eventpulse/shared';
import { Event } from '../models/Event.js';
import { EventSession } from '../models/EventSession.js';
import { TicketType } from '../models/TicketType.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/common.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/http.js';
import { buildMeta, parsePagination } from '../utils/helpers.js';
import { logAdminAction } from '../services/auditService.js';

async function attachTicketTypes(sessions) {
  const ids = sessions.map((s) => s._id);
  const ticketTypes = await TicketType.find({ sessionId: { $in: ids } }).sort({ priceMinor: 1 }).lean();
  const map = new Map();
  for (const tt of ticketTypes) {
    const key = String(tt.sessionId);
    const list = map.get(key) || [];
    list.push({
      ...tt,
      availableQuantity: Math.max(0, tt.totalQuantity - (tt.reservedQuantity + tt.soldQuantity)),
    });
    map.set(key, list);
  }
  return sessions.map((s) => ({ ...s, ticketTypes: map.get(String(s._id)) || [] }));
}

export const sessionRouter = Router();

sessionRouter.get(
  '/events/:eventId/sessions',
  asyncHandler(async (req, res) => {
    const sessions = await EventSession.find({ eventId: req.params.eventId, deletedAt: null })
      .sort({ startTime: 1 })
      .lean();
    return sendSuccess(res, await attachTicketTypes(sessions));
  }),
);

sessionRouter.get(
  '/sessions/:id',
  asyncHandler(async (req, res) => {
    const session = await EventSession.findOne({ _id: req.params.id, deletedAt: null })
      .populate('eventId', 'title slug status images mode')
      .lean();
    if (!session) throw new ApiError(404, 'SESSION_NOT_FOUND', 'Session not found');
    const [enriched] = await attachTicketTypes([session]);
    return sendSuccess(res, enriched);
  }),
);

// --- Admin Sessions & Ticket Types ---
export const adminSessionRouter = Router();
adminSessionRouter.use(requireAuth, requireRole(ROLES.ADMIN));

adminSessionRouter.get(
  '/sessions',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort } = parsePagination(req.query, ['startTime', 'createdAt', 'status'], 'startTime');
    const filter = { deletedAt: null };
    if (req.query.eventId && mongoose.isValidObjectId(req.query.eventId)) filter.eventId = req.query.eventId;
    if (req.query.status) filter.status = req.query.status;

    const [sessions, total] = await Promise.all([
      EventSession.find(filter).populate('eventId', 'title slug status').sort(sort).skip(skip).limit(limit).lean(),
      EventSession.countDocuments(filter),
    ]);
    return sendSuccess(res, await attachTicketTypes(sessions), 200, buildMeta(page, limit, total));
  }),
);

adminSessionRouter.post(
  '/events/:eventId/sessions',
  validateBody(sessionSchema),
  asyncHandler(async (req, res) => {
    const event = await Event.findOne({ _id: req.params.eventId, deletedAt: null });
    if (!event) throw new ApiError(404, 'EVENT_NOT_FOUND', 'Event not found');
    const session = await EventSession.create({ ...req.validatedBody, eventId: event._id });
    await logAdminAction({
      adminUserId: req.user._id,
      action: 'CREATE_SESSION',
      entityType: 'EventSession',
      entityId: session._id,
      metadata: { eventId: String(event._id), label: session.label },
    });
    return sendSuccess(res, session, 201);
  }),
);

adminSessionRouter.patch(
  '/sessions/:id',
  validateBody(sessionSchema.innerType ? sessionSchema.innerType().partial() : sessionSchema),
  asyncHandler(async (req, res) => {
    const session = await EventSession.findOneAndUpdate(
      { _id: req.params.id, deletedAt: null },
      { $set: req.validatedBody },
      { new: true },
    );
    if (!session) throw new ApiError(404, 'SESSION_NOT_FOUND', 'Session not found');
    await logAdminAction({ adminUserId: req.user._id, action: 'UPDATE_SESSION', entityType: 'EventSession', entityId: session._id });
    return sendSuccess(res, session);
  }),
);

adminSessionRouter.delete(
  '/sessions/:id',
  asyncHandler(async (req, res) => {
    const session = await EventSession.findOneAndUpdate(
      { _id: req.params.id, deletedAt: null },
      { $set: { deletedAt: new Date() } },
      { new: true },
    );
    if (!session) throw new ApiError(404, 'SESSION_NOT_FOUND', 'Session not found');
    await logAdminAction({ adminUserId: req.user._id, action: 'DELETE_SESSION', entityType: 'EventSession', entityId: session._id });
    return sendSuccess(res, { id: session._id, deleted: true });
  }),
);

adminSessionRouter.post(
  '/sessions/:sessionId/ticket-types',
  validateBody(ticketTypeSchema),
  asyncHandler(async (req, res) => {
    const session = await EventSession.findOne({ _id: req.params.sessionId, deletedAt: null });
    if (!session) throw new ApiError(404, 'SESSION_NOT_FOUND', 'Session not found');
    const ticketType = await TicketType.create({
      ...req.validatedBody,
      eventId: session.eventId,
      sessionId: session._id,
    });
    await logAdminAction({
      adminUserId: req.user._id,
      action: 'CREATE_TICKET_TYPE',
      entityType: 'TicketType',
      entityId: ticketType._id,
      metadata: { sessionId: String(session._id), name: ticketType.name, priceMinor: ticketType.priceMinor },
    });
    return sendSuccess(res, ticketType, 201);
  }),
);

adminSessionRouter.patch(
  '/ticket-types/:id',
  validateBody(ticketTypeSchema.partial()),
  asyncHandler(async (req, res) => {
    const existing = await TicketType.findById(req.params.id);
    if (!existing) throw new ApiError(404, 'TICKET_TYPE_NOT_FOUND', 'Ticket type not found');

    if (
      req.validatedBody.totalQuantity !== undefined &&
      req.validatedBody.totalQuantity < existing.reservedQuantity + existing.soldQuantity
    ) {
      throw new ApiError(
        409,
        'QUANTITY_BELOW_COMMITTED',
        `Total quantity cannot be less than already reserved + sold (${existing.reservedQuantity + existing.soldQuantity}).`,
      );
    }

    Object.assign(existing, req.validatedBody);
    await existing.save();
    await logAdminAction({ adminUserId: req.user._id, action: 'UPDATE_TICKET_TYPE', entityType: 'TicketType', entityId: existing._id });
    return sendSuccess(res, existing);
  }),
);

adminSessionRouter.delete(
  '/ticket-types/:id',
  asyncHandler(async (req, res) => {
    const existing = await TicketType.findById(req.params.id);
    if (!existing) throw new ApiError(404, 'TICKET_TYPE_NOT_FOUND', 'Ticket type not found');
    if (existing.soldQuantity > 0 || existing.reservedQuantity > 0) {
      existing.isActive = false;
      await existing.save();
      return sendSuccess(res, { id: existing._id, deactivated: true });
    }
    await TicketType.findByIdAndDelete(existing._id);
    await logAdminAction({ adminUserId: req.user._id, action: 'DELETE_TICKET_TYPE', entityType: 'TicketType', entityId: existing._id });
    return sendSuccess(res, { id: existing._id, deleted: true });
  }),
);
