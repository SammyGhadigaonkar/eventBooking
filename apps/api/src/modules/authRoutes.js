import { Router } from 'express';
import bcrypt from 'bcryptjs';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  ROLES,
  USER_STATUS,
} from '@eventpulse/shared';
import { User } from '../models/User.js';
import { RefreshToken, PasswordResetToken } from '../models/AuthTokens.js';
import { env } from '../config/env.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/http.js';
import { randomToken, sha256 } from '../utils/helpers.js';
import { signAccessToken } from '../middleware/auth.js';
import { authLimiter, validateBody } from '../middleware/common.js';
import { sendWelcomeEmail, sendPasswordResetEmail } from '../services/emailService.js';

const router = Router();
const REFRESH_COOKIE = 'ep_refresh_token';
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function setRefreshCookie(res, rawToken) {
  res.cookie(REFRESH_COOKIE, rawToken, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'lax',
    path: '/api/v1/auth',
    maxAge: REFRESH_TTL_MS,
  });
}

function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'lax',
    path: '/api/v1/auth',
  });
}

async function issueSession(res, user, userAgent = '') {
  const rawRefresh = randomToken(40);
  await RefreshToken.create({
    userId: user._id,
    tokenHash: sha256(rawRefresh),
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    userAgent: String(userAgent || '').slice(0, 200),
  });
  setRefreshCookie(res, rawRefresh);
  return signAccessToken(user);
}

router.post(
  '/register',
  authLimiter,
  validateBody(registerSchema),
  asyncHandler(async (req, res) => {
    const { name, email, phone, password } = req.validatedBody;
    const existing = await User.findOne({ email });
    if (existing) {
      throw new ApiError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      name,
      email,
      phone: phone || '',
      passwordHash,
      role: ROLES.USER,
      status: USER_STATUS.ACTIVE,
    });

    const accessToken = await issueSession(res, user, req.headers['user-agent']);
    sendWelcomeEmail(user);

    return sendSuccess(res, { user: user.toJSON(), accessToken }, 201);
  }),
);

router.post(
  '/login',
  authLimiter,
  validateBody(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.validatedBody;
    const user = await User.findOne({ email, deletedAt: null }).select('+passwordHash');
    if (!user) {
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }
    if (user.status !== USER_STATUS.ACTIVE) {
      throw new ApiError(403, 'ACCOUNT_SUSPENDED', 'Your account has been suspended. Contact support.');
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }

    const accessToken = await issueSession(res, user, req.headers['user-agent']);
    return sendSuccess(res, { user: user.toJSON(), accessToken });
  }),
);

router.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const raw = req.cookies?.[REFRESH_COOKIE];
    if (!raw) {
      throw new ApiError(401, 'NO_REFRESH_TOKEN', 'Refresh token missing');
    }

    const tokenDoc = await RefreshToken.findOne({
      tokenHash: sha256(raw),
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    });
    if (!tokenDoc) {
      clearRefreshCookie(res);
      throw new ApiError(401, 'INVALID_REFRESH_TOKEN', 'Session expired. Please sign in again.');
    }

    const user = await User.findOne({ _id: tokenDoc.userId, deletedAt: null });
    if (!user || user.status !== USER_STATUS.ACTIVE) {
      tokenDoc.revokedAt = new Date();
      await tokenDoc.save();
      clearRefreshCookie(res);
      throw new ApiError(401, 'UNAUTHORIZED', 'Account unavailable');
    }

    // Rotate refresh token
    tokenDoc.revokedAt = new Date();
    await tokenDoc.save();
    const accessToken = await issueSession(res, user, req.headers['user-agent']);

    return sendSuccess(res, { user: user.toJSON(), accessToken });
  }),
);

router.post(
  '/logout',
  asyncHandler(async (req, res) => {
    const raw = req.cookies?.[REFRESH_COOKIE];
    if (raw) {
      await RefreshToken.updateOne({ tokenHash: sha256(raw) }, { $set: { revokedAt: new Date() } });
    }
    clearRefreshCookie(res);
    return sendSuccess(res, { message: 'Logged out successfully' });
  }),
);

router.post(
  '/forgot-password',
  authLimiter,
  validateBody(forgotPasswordSchema),
  asyncHandler(async (req, res) => {
    const { email } = req.validatedBody;
    const user = await User.findOne({ email, deletedAt: null });
    let devResetToken;
    if (user && user.status === USER_STATUS.ACTIVE) {
      const rawToken = randomToken(32);
      await PasswordResetToken.create({
        userId: user._id,
        tokenHash: sha256(rawToken),
        expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      });
      sendPasswordResetEmail(user, rawToken);
      if (!env.isProd) devResetToken = rawToken;
    }

    return sendSuccess(res, {
      message: 'If an account exists for that email, a password reset link has been sent.',
      ...(devResetToken ? { devResetToken } : {}),
    });
  }),
);

router.post(
  '/reset-password',
  authLimiter,
  validateBody(resetPasswordSchema),
  asyncHandler(async (req, res) => {
    const { token, password } = req.validatedBody;
    const resetDoc = await PasswordResetToken.findOne({
      tokenHash: sha256(token),
      usedAt: null,
      expiresAt: { $gt: new Date() },
    });
    if (!resetDoc) {
      throw new ApiError(400, 'INVALID_RESET_TOKEN', 'Reset token is invalid or has expired');
    }

    const user = await User.findOne({ _id: resetDoc.userId, deletedAt: null });
    if (!user) {
      throw new ApiError(404, 'USER_NOT_FOUND', 'User account not found');
    }

    user.passwordHash = await bcrypt.hash(password, 12);
    await user.save();

    resetDoc.usedAt = new Date();
    await resetDoc.save();

    // Revoke all active refresh tokens on password change
    await RefreshToken.updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });

    return sendSuccess(res, { message: 'Password updated successfully. Please log in.' });
  }),
);

export const authRouter = router;
