import { Router } from 'express';
import mongoose from 'mongoose';
import {
  eventSchema,
  eventStatusSchema,
  EVENT_MODES,
  EVENT_STATUS,
  ROLES,
  SESSION_STATUS,
} from '@eventpulse/shared';
import { Event } from '../models/Event.js';
import { EventCategory } from '../models/EventCategory.js';
import { Location } from '../models/Location.js';
import { Artist } from '../models/Artist.js';
import { EventSession } from '../models/EventSession.js';
import { TicketType } from '../models/TicketType.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/common.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/http.js';
import { buildMeta, escapeRegex, parsePagination, uniqueSlug } from '../utils/helpers.js';
import { logAdminAction } from '../services/auditService.js';

/**
 * Enrich a list of event docs with their next upcoming session & lowest ticket price.
 */
async function enrichEventsWithSessionSummary(events) {
  if (!events.length) return events;
  const eventIds = events.map((e) => e._id);
  const now = new Date();

  const [sessions, ticketTypes] = await Promise.all([
    EventSession.find({
      eventId: { $in: eventIds },
      deletedAt: null,
      status: { $in: [SESSION_STATUS.OPEN, SESSION_STATUS.SOLD_OUT] },
      startTime: { $gte: now },
    })
      .sort({ startTime: 1 })
      .lean(),
    TicketType.find({ eventId: { $in: eventIds }, isActive: true }).lean(),
  ]);

  const nextSessionMap = new Map();
  for (const s of sessions) {
    const key = String(s.eventId);
    if (!nextSessionMap.has(key)) nextSessionMap.set(key, s);
  }

  const minPriceMap = new Map();
  const availMap = new Map();
  for (const tt of ticketTypes) {
    const key = String(tt.eventId);
    const prevMin = minPriceMap.get(key);
    if (prevMin === undefined || tt.priceMinor < prevMin) minPriceMap.set(key, tt.priceMinor);
    const avail = Math.max(0, tt.totalQuantity - (tt.reservedQuantity + tt.soldQuantity));
    availMap.set(key, (availMap.get(key) || 0) + avail);
  }

  return events.map((e) => {
    const key = String(e._id);
    const nextSession = nextSessionMap.get(key) || null;
    return {
      ...e,
      nextSession,
      startingPriceMinor: minPriceMap.has(key) ? minPriceMap.get(key) : null,
      totalAvailableTickets: availMap.get(key) || 0,
    };
  });
}

export const eventRouter = Router();

eventRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort, search } = parsePagination(req.query, ['title', 'createdAt', 'updatedAt']);
    const filter = { deletedAt: null, status: EVENT_STATUS.PUBLISHED };

    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ title: rx }, { summary: rx }, { tags: rx }];
    }

    if (req.query.featured === 'true') filter.isFeatured = true;
    if (req.query.popular === 'true') filter.isPopular = true;
    if (req.query.mode && Object.values(EVENT_MODES).includes(req.query.mode)) filter.mode = req.query.mode;

    if (req.query.category) {
      const cat = mongoose.isValidObjectId(req.query.category)
        ? { _id: req.query.category }
        : await EventCategory.findOne({ slug: req.query.category }).select('_id').lean();
      if (!cat) return sendSuccess(res, [], 200, buildMeta(page, limit, 0));
      filter.categoryId = cat._id;
    }

    if (req.query.location) {
      if (mongoose.isValidObjectId(req.query.location)) {
        filter.locationId = req.query.location;
      } else {
        const locs = await Location.find({
          deletedAt: null,
          $or: [{ slug: req.query.location }, { city: new RegExp(`^${escapeRegex(req.query.location)}$`, 'i') }],
        })
          .select('_id')
          .lean();
        if (!locs.length) return sendSuccess(res, [], 200, buildMeta(page, limit, 0));
        filter.locationId = { $in: locs.map((l) => l._id) };
      }
    }

    if (req.query.artist) {
      const artist = mongoose.isValidObjectId(req.query.artist)
        ? { _id: req.query.artist }
        : await Artist.findOne({ slug: req.query.artist, deletedAt: null }).select('_id').lean();
      if (!artist) return sendSuccess(res, [], 200, buildMeta(page, limit, 0));
      filter.artistIds = artist._id;
    }

    if (req.query.dateFrom || req.query.dateTo) {
      const sessionFilter = { deletedAt: null, status: { $in: [SESSION_STATUS.OPEN, SESSION_STATUS.SOLD_OUT] } };
      sessionFilter.startTime = {};
      if (req.query.dateFrom) sessionFilter.startTime.$gte = new Date(req.query.dateFrom);
      if (req.query.dateTo) sessionFilter.startTime.$lte = new Date(req.query.dateTo);
      const matchingSessions = await EventSession.distinct('eventId', sessionFilter);
      if (!matchingSessions.length) return sendSuccess(res, [], 200, buildMeta(page, limit, 0));
      filter._id = { $in: matchingSessions };
    }

    const [rawItems, total] = await Promise.all([
      Event.find(filter)
        .populate('categoryId', 'name slug icon')
        .populate('locationId', 'name venueName city slug')
        .populate('artistIds', 'name slug genre imageUrl')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Event.countDocuments(filter),
    ]);

    const items = await enrichEventsWithSessionSummary(rawItems);
    return sendSuccess(res, items, 200, buildMeta(page, limit, total));
  }),
);

eventRouter.get(
  '/:slugOrId',
  asyncHandler(async (req, res) => {
    const cond = mongoose.isValidObjectId(req.params.slugOrId)
      ? { _id: req.params.slugOrId }
      : { slug: req.params.slugOrId };

    const event = await Event.findOne({ ...cond, status: EVENT_STATUS.PUBLISHED, deletedAt: null })
      .populate('categoryId', 'name slug icon')
      .populate('locationId')
      .populate('artistIds')
      .lean();

    if (!event) throw new ApiError(404, 'EVENT_NOT_FOUND', 'Event not found');

    const sessions = await EventSession.find({
      eventId: event._id,
      deletedAt: null,
      status: { $ne: SESSION_STATUS.CANCELLED },
    })
      .sort({ startTime: 1 })
      .lean();

    const sessionIds = sessions.map((s) => s._id);
    const ticketTypes = await TicketType.find({ sessionId: { $in: sessionIds }, isActive: true })
      .sort({ priceMinor: 1 })
      .lean();

    const ticketsBySession = new Map();
    for (const tt of ticketTypes) {
      const key = String(tt.sessionId);
      const arr = ticketsBySession.get(key) || [];
      arr.push({
        ...tt,
        availableQuantity: Math.max(0, tt.totalQuantity - (tt.reservedQuantity + tt.soldQuantity)),
      });
      ticketsBySession.set(key, arr);
    }

    const enrichedSessions = sessions.map((s) => ({
      ...s,
      ticketTypes: ticketsBySession.get(String(s._id)) || [],
    }));

    return sendSuccess(res, { ...event, sessions: enrichedSessions });
  }),
);

// --- Admin Event Management ---
export const adminEventRouter = Router();
adminEventRouter.use(requireAuth, requireRole(ROLES.ADMIN));

adminEventRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort, search } = parsePagination(req.query, ['title', 'status', 'createdAt']);
    const filter = { deletedAt: null };
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ title: rx }, { summary: rx }];
    }
    if (req.query.status && Object.values(EVENT_STATUS).includes(req.query.status)) filter.status = req.query.status;
    if (req.query.categoryId && mongoose.isValidObjectId(req.query.categoryId)) filter.categoryId = req.query.categoryId;

    const [items, total] = await Promise.all([
      Event.find(filter)
        .populate('categoryId', 'name slug')
        .populate('locationId', 'name venueName city')
        .populate('artistIds', 'name')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Event.countDocuments(filter),
    ]);
    return sendSuccess(res, items, 200, buildMeta(page, limit, total));
  }),
);

adminEventRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const event = await Event.findOne({ _id: req.params.id, deletedAt: null })
      .populate('categoryId', 'name slug')
      .populate('locationId', 'name venueName city')
      .populate('artistIds', 'name slug')
      .lean();
    if (!event) throw new ApiError(404, 'EVENT_NOT_FOUND', 'Event not found');
    return sendSuccess(res, event);
  }),
);

adminEventRouter.post(
  '/',
  validateBody(eventSchema),
  asyncHandler(async (req, res) => {
    const payload = { ...req.validatedBody, slug: uniqueSlug(req.validatedBody.title) };
    const event = await Event.create(payload);
    await logAdminAction({
      adminUserId: req.user._id,
      action: 'CREATE_EVENT',
      entityType: 'Event',
      entityId: event._id,
      metadata: { title: event.title, status: event.status },
    });
    return sendSuccess(res, event, 201);
  }),
);

adminEventRouter.patch(
  '/:id',
  validateBody(eventSchema.partial()),
  asyncHandler(async (req, res) => {
    const event = await Event.findOneAndUpdate(
      { _id: req.params.id, deletedAt: null },
      { $set: req.validatedBody },
      { new: true },
    );
    if (!event) throw new ApiError(404, 'EVENT_NOT_FOUND', 'Event not found');
    await logAdminAction({
      adminUserId: req.user._id,
      action: 'UPDATE_EVENT',
      entityType: 'Event',
      entityId: event._id,
      metadata: { title: event.title },
    });
    return sendSuccess(res, event);
  }),
);

adminEventRouter.patch(
  '/:id/status',
  validateBody(eventStatusSchema),
  asyncHandler(async (req, res) => {
    const event = await Event.findOneAndUpdate(
      { _id: req.params.id, deletedAt: null },
      { $set: { status: req.validatedBody.status } },
      { new: true },
    );
    if (!event) throw new ApiError(404, 'EVENT_NOT_FOUND', 'Event not found');
    await logAdminAction({
      adminUserId: req.user._id,
      action: 'UPDATE_EVENT_STATUS',
      entityType: 'Event',
      entityId: event._id,
      metadata: { status: event.status },
    });
    return sendSuccess(res, event);
  }),
);

adminEventRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const event = await Event.findOneAndUpdate(
      { _id: req.params.id, deletedAt: null },
      { $set: { deletedAt: new Date(), status: EVENT_STATUS.CANCELLED } },
      { new: true },
    );
    if (!event) throw new ApiError(404, 'EVENT_NOT_FOUND', 'Event not found');
    await logAdminAction({
      adminUserId: req.user._id,
      action: 'DELETE_EVENT',
      entityType: 'Event',
      entityId: event._id,
      metadata: { title: event.title },
    });
    return sendSuccess(res, { id: event._id, deleted: true });
  }),
);
