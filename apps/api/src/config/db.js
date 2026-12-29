import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from './logger.js';

let supportsTransactions = null;

export async function connectDB() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  await mongoose.connect(env.MONGODB_URI, {
    autoIndex: !env.isProd,
  });
  logger.info('Connected to MongoDB', { host: mongoose.connection.host, db: mongoose.connection.name });

  try {
    const admin = mongoose.connection.db.admin();
    const status = await admin.command({ hello: 1 });
    supportsTransactions = Boolean(status.setName || status.msg === 'isdbgrid');
  } catch {
    supportsTransactions = false;
  }
  logger.info('MongoDB transaction capability detected', { supportsTransactions });
  return mongoose.connection;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

/**
 * Runs work inside a MongoDB transaction when connected to a replica set/mongos,
 * otherwise executes directly (atomic conditional updates still protect inventory).
 */
export async function withOptionalTransaction(fn) {
  if (supportsTransactions === false) {
    return fn(null);
  }
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } catch (err) {
    // Graceful fallback if standalone MongoDB rejects transactions
    if (String(err?.message || '').includes('Transaction numbers are only allowed')) {
      supportsTransactions = false;
      logger.warn('Falling back to atomic operations without multi-doc transactions (standalone MongoDB).');
      return fn(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
}

export function isDBReady() {
  return mongoose.connection.readyState === 1;
}
