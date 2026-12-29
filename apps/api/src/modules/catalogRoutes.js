import { Router } from 'express';
import mongoose from 'mongoose';
import {
  categorySchema,
  locationSchema,
  artistSchema,
  EVENT_STATUS,
  ROLES,
} from '@eventpulse/shared';
import { EventCategory } from '../models/EventCategory.js';
import { Location } from '../models/Location.js';
import { Artist } from '../models/Artist.js';
import { Event } from '../models/Event.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/common.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/http.js';
import { buildMeta, escapeRegex, parsePagination, slugify, uniqueSlug } from '../utils/helpers.js';
import { logAdminAction } from '../services/auditService.js';

function bySlugOrId(value) {
  return mongoose.isValidObjectId(value) ? { _id: value } : { slug: value };
}

// ---------- Categories ----------
export const categoryRouter = Router();
categoryRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    const items = await EventCategory.find({ isActive: true }).sort({ name: 1 }).lean();
    return sendSuccess(res, items);
  }),
);

export const adminCategoryRouter = Router();
adminCategoryRouter.use(requireAuth, requireRole(ROLES.ADMIN));

adminCategoryRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort, search } = parsePagination(req.query, ['name', 'createdAt'], 'name');
    const filter = search ? { name: new RegExp(escapeRegex(search), 'i') } : {};
    const [items, total] = await Promise.all([
      EventCategory.find(filter).sort(sort).skip(skip).limit(limit).lean(),
      EventCategory.countDocuments(filter),
    ]);
    return sendSuccess(res, items, 200, buildMeta(page, limit, total));
  }),
);

adminCategoryRouter.post(
  '/',
  validateBody(categorySchema),
  asyncHandler(async (req, res) => {
    const cat = await EventCategory.create({
      ...req.validatedBody,
      slug: slugify(req.validatedBody.name),
    });
    await logAdminAction({ adminUserId: req.user._id, action: 'CREATE_CATEGORY', entityType: 'EventCategory', entityId: cat._id, metadata: { name: cat.name } });
    return sendSuccess(res, cat, 201);
  }),
);

adminCategoryRouter.patch(
  '/:id',
  validateBody(categorySchema.partial()),
  asyncHandler(async (req, res) => {
    const update = { ...req.validatedBody };
    if (update.name) update.slug = slugify(update.name);
    const cat = await EventCategory.findByIdAndUpdate(req.params.id, { $set: update }, { new: true });
    if (!cat) throw new ApiError(404, 'CATEGORY_NOT_FOUND', 'Category not found');
    await logAdminAction({ adminUserId: req.user._id, action: 'UPDATE_CATEGORY', entityType: 'EventCategory', entityId: cat._id, metadata: update });
    return sendSuccess(res, cat);
  }),
);

adminCategoryRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const used = await Event.countDocuments({ categoryId: req.params.id, deletedAt: null });
    if (used > 0) {
      throw new ApiError(409, 'CATEGORY_IN_USE', 'Cannot delete category assigned to active events');
    }
    const cat = await EventCategory.findByIdAndDelete(req.params.id);
    if (!cat) throw new ApiError(404, 'CATEGORY_NOT_FOUND', 'Category not found');
    await logAdminAction({ adminUserId: req.user._id, action: 'DELETE_CATEGORY', entityType: 'EventCategory', entityId: cat._id });
    return sendSuccess(res, { id: cat._id, deleted: true });
  }),
);

// ---------- Locations ----------
export const locationRouter = Router();
locationRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort, search } = parsePagination(req.query, ['name', 'city', 'createdAt'], 'name');
    const filter = { deletedAt: null };
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: rx }, { venueName: rx }, { city: rx }];
    }
    if (req.query.city) filter.city = new RegExp(`^${escapeRegex(req.query.city)}$`, 'i');
    const [items, total] = await Promise.all([
      Location.find(filter).sort(sort).skip(skip).limit(limit).lean(),
      Location.countDocuments(filter),
    ]);
    return sendSuccess(res, items, 200, buildMeta(page, limit, total));
  }),
);

locationRouter.get(
  '/:slugOrId',
  asyncHandler(async (req, res) => {
    const location = await Location.findOne({ ...bySlugOrId(req.params.slugOrId), deletedAt: null }).lean();
    if (!location) throw new ApiError(404, 'LOCATION_NOT_FOUND', 'Location not found');
    const events = await Event.find({ locationId: location._id, status: EVENT_STATUS.PUBLISHED, deletedAt: null })
      .populate('categoryId', 'name slug')
      .populate('artistIds', 'name slug imageUrl')
      .sort({ createdAt: -1 })
      .lean();
    return sendSuccess(res, { ...location, events });
  }),
);

export const adminLocationRouter = Router();
adminLocationRouter.use(requireAuth, requireRole(ROLES.ADMIN));

adminLocationRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort, search } = parsePagination(req.query, ['name', 'city', 'createdAt']);
    const filter = { deletedAt: null };
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: rx }, { venueName: rx }, { city: rx }];
    }
    const [items, total] = await Promise.all([
      Location.find(filter).sort(sort).skip(skip).limit(limit).lean(),
      Location.countDocuments(filter),
    ]);
    return sendSuccess(res, items, 200, buildMeta(page, limit, total));
  }),
);

adminLocationRouter.post(
  '/',
  validateBody(locationSchema),
  asyncHandler(async (req, res) => {
    const loc = await Location.create({ ...req.validatedBody, slug: uniqueSlug(req.validatedBody.venueName || req.validatedBody.name) });
    await logAdminAction({ adminUserId: req.user._id, action: 'CREATE_LOCATION', entityType: 'Location', entityId: loc._id, metadata: { name: loc.name } });
    return sendSuccess(res, loc, 201);
  }),
);

adminLocationRouter.patch(
  '/:id',
  validateBody(locationSchema.partial()),
  asyncHandler(async (req, res) => {
    const loc = await Location.findOneAndUpdate({ _id: req.params.id, deletedAt: null }, { $set: req.validatedBody }, { new: true });
    if (!loc) throw new ApiError(404, 'LOCATION_NOT_FOUND', 'Location not found');
    await logAdminAction({ adminUserId: req.user._id, action: 'UPDATE_LOCATION', entityType: 'Location', entityId: loc._id });
    return sendSuccess(res, loc);
  }),
);

adminLocationRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const loc = await Location.findOneAndUpdate({ _id: req.params.id, deletedAt: null }, { $set: { deletedAt: new Date() } }, { new: true });
    if (!loc) throw new ApiError(404, 'LOCATION_NOT_FOUND', 'Location not found');
    await logAdminAction({ adminUserId: req.user._id, action: 'DELETE_LOCATION', entityType: 'Location', entityId: loc._id });
    return sendSuccess(res, { id: loc._id, deleted: true });
  }),
);

// ---------- Artists ----------
export const artistRouter = Router();
artistRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort, search } = parsePagination(req.query, ['name', 'genre', 'createdAt'], 'name');
    const filter = { deletedAt: null };
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: rx }, { genre: rx }];
    }
    const [items, total] = await Promise.all([
      Artist.find(filter).sort(sort).skip(skip).limit(limit).lean(),
      Artist.countDocuments(filter),
    ]);
    return sendSuccess(res, items, 200, buildMeta(page, limit, total));
  }),
);

artistRouter.get(
  '/:slugOrId',
  asyncHandler(async (req, res) => {
    const artist = await Artist.findOne({ ...bySlugOrId(req.params.slugOrId), deletedAt: null }).lean();
    if (!artist) throw new ApiError(404, 'ARTIST_NOT_FOUND', 'Artist not found');
    const events = await Event.find({ artistIds: artist._id, status: EVENT_STATUS.PUBLISHED, deletedAt: null })
      .populate('categoryId', 'name slug')
      .populate('locationId', 'name venueName city slug')
      .sort({ createdAt: -1 })
      .lean();
    return sendSuccess(res, { ...artist, events });
  }),
);

export const adminArtistRouter = Router();
adminArtistRouter.use(requireAuth, requireRole(ROLES.ADMIN));

adminArtistRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort, search } = parsePagination(req.query, ['name', 'genre', 'createdAt']);
    const filter = { deletedAt: null };
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: rx }, { genre: rx }];
    }
    const [items, total] = await Promise.all([
      Artist.find(filter).sort(sort).skip(skip).limit(limit).lean(),
      Artist.countDocuments(filter),
    ]);
    return sendSuccess(res, items, 200, buildMeta(page, limit, total));
  }),
);

adminArtistRouter.post(
  '/',
  validateBody(artistSchema),
  asyncHandler(async (req, res) => {
    const artist = await Artist.create({ ...req.validatedBody, slug: uniqueSlug(req.validatedBody.name) });
    await logAdminAction({ adminUserId: req.user._id, action: 'CREATE_ARTIST', entityType: 'Artist', entityId: artist._id, metadata: { name: artist.name } });
    return sendSuccess(res, artist, 201);
  }),
);

adminArtistRouter.patch(
  '/:id',
  validateBody(artistSchema.partial()),
  asyncHandler(async (req, res) => {
    const artist = await Artist.findOneAndUpdate({ _id: req.params.id, deletedAt: null }, { $set: req.validatedBody }, { new: true });
    if (!artist) throw new ApiError(404, 'ARTIST_NOT_FOUND', 'Artist not found');
    await logAdminAction({ adminUserId: req.user._id, action: 'UPDATE_ARTIST', entityType: 'Artist', entityId: artist._id });
    return sendSuccess(res, artist);
  }),
);

adminArtistRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const artist = await Artist.findOneAndUpdate({ _id: req.params.id, deletedAt: null }, { $set: { deletedAt: new Date() } }, { new: true });
    if (!artist) throw new ApiError(404, 'ARTIST_NOT_FOUND', 'Artist not found');
    await logAdminAction({ adminUserId: req.user._id, action: 'DELETE_ARTIST', entityType: 'Artist', entityId: artist._id });
    return sendSuccess(res, { id: artist._id, deleted: true });
  }),
);
