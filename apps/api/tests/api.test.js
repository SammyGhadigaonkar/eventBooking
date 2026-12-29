import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { mockPaymentProvider } from '../src/services/payment/mockPaymentProvider.js';
import { generateQrDataUrl, slugify, timingSafeHexEqual, parsePagination } from '../src/utils/helpers.js';

const app = createApp();

test('GET /api/v1/health returns standard envelope', async () => {
  const res = await request(app).get('/api/v1/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.data.service, 'eventpulse-api');
  assert.equal(res.body.data.paymentProvider, 'mock');
});

test('Unknown route returns 404 standard error envelope with requestId', async () => {
  const res = await request(app).get('/api/v1/does-not-exist');
  assert.equal(res.status, 404);
  assert.equal(res.body.success, false);
  assert.equal(res.body.error.code, 'NOT_FOUND');
  assert.ok(res.body.requestId);
});

test('Protected admin route rejects unauthenticated access with 401', async () => {
  const res = await request(app).get('/api/v1/admin/dashboard/summary');
  assert.equal(res.status, 401);
  assert.equal(res.body.success, false);
  assert.equal(res.body.error.code, 'UNAUTHORIZED');
});

test('POST /api/v1/auth/register rejects invalid payload with 400 validation details', async () => {
  const res = await request(app)
    .post('/api/v1/auth/register')
    .send({ name: 'A', email: 'not-an-email', password: '123' });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  assert.ok(Array.isArray(res.body.error.details));
  assert.ok(res.body.error.details.length >= 2);
});

test('Webhook endpoint rejects missing or forged HMAC signature', async () => {
  const res = await request(app)
    .post('/api/v1/payments/webhooks/mock')
    .set('x-webhook-signature', 'deadbeef')
    .send({ eventId: 'evt_1', eventType: 'payment.captured', providerOrderId: 'ord_1' });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'INVALID_WEBHOOK_SIGNATURE');
});

test('Mock payment provider HMAC-SHA256 signing verifies valid and rejects tampered payloads', () => {
  const sig = mockPaymentProvider.signPayment({ providerOrderId: 'ORD-1', providerPaymentId: 'PAY-1' });
  assert.equal(mockPaymentProvider.verifySignature({ providerOrderId: 'ORD-1', providerPaymentId: 'PAY-1', signature: sig }), true);
  assert.equal(mockPaymentProvider.verifySignature({ providerOrderId: 'ORD-1', providerPaymentId: 'PAY-2', signature: sig }), false);

  const raw = JSON.stringify({ eventId: 'evt_1', amountMinor: 50000 });
  const whSig = mockPaymentProvider.signWebhookPayload(raw);
  assert.equal(mockPaymentProvider.verifyWebhookSignature(raw, whSig), true);
  assert.equal(mockPaymentProvider.verifyWebhookSignature(raw.replace('50000', '100'), whSig), false);
});

test('Helpers: slugify, timingSafeHexEqual, parsePagination, QR generation', async () => {
  assert.equal(slugify('Sunset Fest: Mumbai 2026!'), 'sunset-fest-mumbai-2026');
  assert.equal(timingSafeHexEqual('abc123', 'abc123'), true);
  assert.equal(timingSafeHexEqual('abc123', 'abc124'), false);
  const pg = parsePagination({ page: '0', limit: '999', sortBy: '$where' }, ['createdAt']);
  assert.equal(pg.page, 1);
  assert.equal(pg.limit, 100);
  assert.equal(pg.sortBy, 'createdAt');
  const qr = await generateQrDataUrl({ t: 'TKT-123' });
  assert.ok(qr.startsWith('data:image/png;base64,'));
});
