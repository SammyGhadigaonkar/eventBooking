import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeBookingTotals,
  formatMoney,
  registerSchema,
  createBookingSchema,
} from '../src/index.js';

test('computeBookingTotals calculates subtotal, fee, tax and total in minor units', () => {
  const result = computeBookingTotals({
    items: [
      { ticketTypeId: '1', quantity: 2, unitPriceMinor: 50000 },
      { ticketTypeId: '2', quantity: 1, unitPriceMinor: 100000 },
    ],
    convenienceFeePercent: 5,
    taxPercent: 18,
    currency: 'INR',
  });

  assert.equal(result.subtotalMinor, 200000);
  assert.equal(result.feeMinor, 10000);
  assert.equal(result.taxMinor, 1800);
  assert.equal(result.totalMinor, 211800);
  assert.equal(result.items[0].lineTotalMinor, 100000);
  assert.equal(result.items[1].lineTotalMinor, 100000);
});

test('formatMoney formats INR minor units cleanly', () => {
  assert.equal(formatMoney(150000, 'INR'), '₹1,500');
  assert.equal(formatMoney(49950, 'INR'), '₹499.50');
});

test('registerSchema enforces password strength', () => {
  const bad = registerSchema.safeParse({
    name: 'Test User',
    email: 'test@example.com',
    password: 'weak',
  });
  assert.equal(bad.success, false);

  const good = registerSchema.safeParse({
    name: 'Test User',
    email: 'Test@Example.com',
    password: 'Password123',
  });
  assert.equal(good.success, true);
  assert.equal(good.data.email, 'test@example.com');
});

test('createBookingSchema rejects empty items or invalid ObjectIds', () => {
  assert.equal(
    createBookingSchema.safeParse({ sessionId: 'bad-id', items: [] }).success,
    false,
  );
  assert.equal(
    createBookingSchema.safeParse({
      sessionId: '507f1f77bcf86cd799439011',
      items: [{ ticketTypeId: '507f1f77bcf86cd799439012', quantity: 2 }],
    }).success,
    true,
  );
});
