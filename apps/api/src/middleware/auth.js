import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { USER_STATUS } from '@eventpulse/shared';
import { ApiError } from '../utils/http.js';

export function signAccessToken(user) {
  return jwt.sign(
    { sub: String(user._id), role: user.role, email: user.email },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN },
  );
}

export async function requireAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) {
      return next(new ApiError(401, 'UNAUTHORIZED', 'Authentication required'));
    }

    let payload;
    try {
      payload = jwt.verify(token, env.JWT_ACCESS_SECRET);
    } catch {
      return next(new ApiError(401, 'TOKEN_INVALID', 'Access token is invalid or expired'));
    }

    const user = await User.findOne({ _id: payload.sub, deletedAt: null }).lean();
    if (!user) {
      return next(new ApiError(401, 'UNAUTHORIZED', 'User account no longer exists'));
    }
    if (user.status !== USER_STATUS.ACTIVE) {
      return next(new ApiError(403, 'ACCOUNT_SUSPENDED', 'Your account has been suspended'));
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'UNAUTHORIZED', 'Authentication required'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, 'FORBIDDEN', 'You do not have permission to perform this action'));
    }
    next();
  };
}
