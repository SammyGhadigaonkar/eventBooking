import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { isDBReady } from './config/db.js';
import { errorHandler, globalLimiter, notFoundHandler, requestIdMiddleware } from './middleware/common.js';
import { uploadDir } from './middleware/upload.js';
import { sendSuccess } from './utils/http.js';
import { authRouter } from './modules/authRoutes.js';
import { userRouter, adminUserRouter } from './modules/userRoutes.js';
import {
  categoryRouter,
  adminCategoryRouter,
  locationRouter,
  adminLocationRouter,
  artistRouter,
  adminArtistRouter,
} from './modules/catalogRoutes.js';
import { eventRouter, adminEventRouter } from './modules/eventRoutes.js';
import { sessionRouter, adminSessionRouter } from './modules/sessionRoutes.js';
import { bookingRouter, adminBookingRouter } from './modules/bookingRoutes.js';
import { paymentRouter, adminPaymentRouter } from './modules/paymentRoutes.js';
import { adminRouter } from './modules/adminRoutes.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(requestIdMiddleware);
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(
    cors({
      origin(origin, cb) {
        if (!origin || env.corsOrigins.includes(origin)) return cb(null, true);
        return cb(new Error('Origin not allowed by CORS'));
      },
      credentials: true,
    }),
  );
  app.use(cookieParser());
  // Preserve rawBody for HMAC webhook signature verification
  app.use(
    express.json({
      limit: '1mb',
      verify(req, _res, buf) {
        if (req.originalUrl?.includes('/payments/webhooks/')) {
          req.rawBody = buf.toString('utf8');
        }
      },
    }),
  );
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use('/uploads', express.static(uploadDir));
  app.use('/api', globalLimiter);

  const api = express.Router();

  api.get('/health', (_req, res) => {
    return sendSuccess(res, {
      service: 'eventpulse-api',
      status: 'ok',
      dbConnected: isDBReady(),
      paymentProvider: env.PAYMENT_PROVIDER,
      timestamp: new Date().toISOString(),
    });
  });

  // Public & User routes
  api.use('/auth', authRouter);
  api.use('/users', userRouter);
  api.use('/categories', categoryRouter);
  api.use('/locations', locationRouter);
  api.use('/artists', artistRouter);
  api.use('/events', eventRouter);
  api.use('/', sessionRouter);
  api.use('/bookings', bookingRouter);
  api.use('/payments', paymentRouter);

  // Admin routes
  api.use('/admin/users', adminUserRouter);
  api.use('/admin/categories', adminCategoryRouter);
  api.use('/admin/locations', adminLocationRouter);
  api.use('/admin/artists', adminArtistRouter);
  api.use('/admin/events', adminEventRouter);
  api.use('/admin', adminSessionRouter);
  api.use('/admin', adminBookingRouter);
  api.use('/admin/payments', adminPaymentRouter);
  api.use('/admin', adminRouter);

  app.use('/api/v1', api);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
