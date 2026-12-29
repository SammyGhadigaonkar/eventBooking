import crypto from 'node:crypto';
import QRCode from 'qrcode';

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

export function uniqueSlug(text) {
  const base = slugify(text) || 'item';
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base}-${suffix}`;
}

export function randomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

export function sha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

export function hmacSha256(secret, payload) {
  return crypto.createHmac('sha256', String(secret)).update(payload).digest('hex');
}

export function timingSafeHexEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function generateCode(prefix = 'EP') {
  const part = crypto.randomBytes(4).toString('hex').toUpperCase();
  const ts = Date.now().toString(36).toUpperCase().slice(-4);
  return `${prefix}-${ts}-${part}`;
}

export async function generateQrDataUrl(payloadObj) {
  const text = typeof payloadObj === 'string' ? payloadObj : JSON.stringify(payloadObj);
  return QRCode.toDataURL(text, {
    width: 240,
    margin: 2,
    color: { dark: '#111827', light: '#ffffff' },
  });
}

export function parsePagination(query, allowedSortFields = ['createdAt'], defaultSort = 'createdAt') {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 12));
  const skip = (page - 1) * limit;
  const sortBy = allowedSortFields.includes(query.sortBy) ? query.sortBy : defaultSort;
  const sortOrder = query.sortOrder === 'asc' ? 1 : -1;
  const search = typeof query.search === 'string' ? query.search.trim().slice(0, 120) : '';
  return {
    page,
    limit,
    skip,
    sort: { [sortBy]: sortOrder },
    sortBy,
    sortOrder: sortOrder === 1 ? 'asc' : 'desc',
    search,
  };
}

export function buildMeta(page, limit, total) {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
