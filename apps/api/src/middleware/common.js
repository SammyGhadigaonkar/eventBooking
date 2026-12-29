import crypto from 'node:crypto';
import rateLimit from 'express-rate-limit';
import { ApiError, sendError } from '../utils/http.js';
import { logger } from '../config/logger.js';
import { env } from '../config/env.js';

export function requestIdMiddleware(req, res, next) {
  req.requestId = req.headers['x-request-id'] || crypto.randomUUID();
  res.setHeader('X-Request-Id', req.requestId);
  next();
}

export function validateBody(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      }));
      return next(new ApiError(400, 'VALIDATION_ERROR', 'Please check your input fields', details));
    }
    req.validatedBody = result.data;
    next();
  };
}

export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isTest ? 1000 : 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests, please try again shortly.' } },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isTest ? 500 : 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many authentication attempts. Try again later.' } },
});

export const bookingLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: env.isTest ? 500 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many booking attempts. Please wait a moment.' } },
});

export function notFoundHandler(req, res) {
  return sendError(res, 404, 'NOT_FOUND', `Route not found: ${req.method} ${req.originalUrl}`);
}

export function errorHandler(err, req, res, _next) {
  // Handle malformed JSON
  if (err?.type === 'entity.parse.failed') {
    return sendError(res, 400, 'INVALID_JSON', 'Malformed JSON request body');
  }
  // Mongoose invalid ObjectId
  if (err?.name === 'CastError') {
    return sendError(res, 400, 'INVALID_ID', `Invalid identifier for field "${err.path}"`);
  }
  // MongoDB duplicate key
  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return sendError(res, 409, 'DUPLICATE_RESOURCE', `A record with this ${field} already exists`);
  }
  // Multer file limit
  if (err?.name === 'MulterError') {
    return sendError(res, 400, 'UPLOAD_ERROR', err.message);
  }
  if (err?.isOperational) {
    return sendError(res, err.statusCode, err.code, err.message, err.details);
  }

  logger.error('Unhandled API error', {
    requestId: req?.requestId,
    message: err?.message,
    stack: env.isProd ? undefined : err?.stack,
  });

  return sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected error occurred. Please try again later.');
}
