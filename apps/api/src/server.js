import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { startBookingExpirySweep, stopBookingExpirySweep } from './services/bookingLifecycleService.js';

async function bootstrap() {
  await connectDB();
  const app = createApp();
  startBookingExpirySweep(60_000);

  const server = app.listen(env.PORT, () => {
    logger.info(`EventPulse API listening`, {
      url: `http://localhost:${env.PORT}/api/v1/health`,
      env: env.NODE_ENV,
      paymentProvider: env.PAYMENT_PROVIDER,
    });
  });

  const shutdown = async (signal) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    stopBookingExpirySweep();
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  logger.error('Failed to start EventPulse API', { message: err?.message, stack: err?.stack });
  process.exit(1);
});
