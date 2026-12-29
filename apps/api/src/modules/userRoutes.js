import { Router } from 'express';
import bcrypt from 'bcryptjs';
import {
  updateProfileSchema,
  changePasswordSchema,
  adminCreateUserSchema,
  adminUpdateUserSchema,
  ROLES,
  USER_STATUS,
} from '@eventpulse/shared';
import { User } from '../models/User.js';
import { RefreshToken } from '../models/AuthTokens.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/common.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/http.js';
import { buildMeta, escapeRegex, parsePagination } from '../utils/helpers.js';
import { logAdminAction } from '../services/auditService.js';

export const userRouter = Router();

userRouter.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    return sendSuccess(res, req.user);
  }),
);

userRouter.patch(
  '/me',
  requireAuth,
  validateBody(updateProfileSchema),
  asyncHandler(async (req, res) => {
    const user = await User.findByIdAndUpdate(req.user._id, { $set: req.validatedBody }, { new: true });
    return sendSuccess(res, user);
  }),
);

userRouter.patch(
  '/me/password',
  requireAuth,
  validateBody(changePasswordSchema),
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).select('+passwordHash');
    const ok = await bcrypt.compare(req.validatedBody.currentPassword, user.passwordHash);
    if (!ok) {
      throw new ApiError(400, 'WRONG_PASSWORD', 'Current password is incorrect');
    }
    user.passwordHash = await bcrypt.hash(req.validatedBody.newPassword, 12);
    await user.save();
    await RefreshToken.updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
    return sendSuccess(res, { message: 'Password updated successfully' });
  }),
);

// --- Admin User Management ---
export const adminUserRouter = Router();
adminUserRouter.use(requireAuth, requireRole(ROLES.ADMIN));

adminUserRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort, search } = parsePagination(req.query, ['name', 'email', 'role', 'status', 'createdAt']);
    const filter = { deletedAt: null };
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
    }
    if (req.query.role && Object.values(ROLES).includes(req.query.role)) filter.role = req.query.role;
    if (req.query.status && Object.values(USER_STATUS).includes(req.query.status)) filter.status = req.query.status;

    const [items, total] = await Promise.all([
      User.find(filter).sort(sort).skip(skip).limit(limit).lean(),
      User.countDocuments(filter),
    ]);
    return sendSuccess(res, items, 200, buildMeta(page, limit, total));
  }),
);

adminUserRouter.post(
  '/',
  validateBody(adminCreateUserSchema),
  asyncHandler(async (req, res) => {
    const { password, ...rest } = req.validatedBody;
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ ...rest, passwordHash });
    await logAdminAction({
      adminUserId: req.user._id,
      action: 'CREATE_USER',
      entityType: 'User',
      entityId: user._id,
      metadata: { email: user.email, role: user.role },
    });
    return sendSuccess(res, user, 201);
  }),
);

adminUserRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const user = await User.findOne({ _id: req.params.id, deletedAt: null }).lean();
    if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'User not found');
    return sendSuccess(res, user);
  }),
);

adminUserRouter.patch(
  '/:id',
  validateBody(adminUpdateUserSchema),
  asyncHandler(async (req, res) => {
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, deletedAt: null },
      { $set: req.validatedBody },
      { new: true },
    );
    if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'User not found');
    if (req.validatedBody.status === USER_STATUS.SUSPENDED) {
      await RefreshToken.updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
    }
    await logAdminAction({
      adminUserId: req.user._id,
      action: 'UPDATE_USER',
      entityType: 'User',
      entityId: user._id,
      metadata: req.validatedBody,
    });
    return sendSuccess(res, user);
  }),
);

adminUserRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    if (String(req.params.id) === String(req.user._id)) {
      throw new ApiError(400, 'SELF_DELETE_FORBIDDEN', 'You cannot deactivate your own admin account');
    }
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, deletedAt: null },
      { $set: { deletedAt: new Date(), status: USER_STATUS.SUSPENDED } },
      { new: true },
    );
    if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'User not found');
    await RefreshToken.updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
    await logAdminAction({
      adminUserId: req.user._id,
      action: 'DELETE_USER',
      entityType: 'User',
      entityId: user._id,
      metadata: { email: user.email },
    });
    return sendSuccess(res, { id: user._id, deleted: true });
  }),
);
