import { AdminAuditLog } from '../models/AdminAuditLog.js';
import { logger } from '../config/logger.js';

export async function logAdminAction({ adminUserId, action, entityType, entityId = '', metadata = {} }) {
  try {
    await AdminAuditLog.create({
      adminUserId,
      action,
      entityType,
      entityId: String(entityId || ''),
      metadata,
    });
  } catch (err) {
    logger.warn('Failed to write admin audit log', { message: err?.message, action, entityType });
  }
}
