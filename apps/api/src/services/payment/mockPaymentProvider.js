import { env } from '../../config/env.js';
import { generateCode, hmacSha256, timingSafeHexEqual } from '../../utils/helpers.js';

/**
 * Mock Payment Provider using real HMAC-SHA256 signatures and webhook verification.
 * Swap in Razorpay or Stripe later by implementing this same interface.
 */
export const mockPaymentProvider = {
  name: 'mock',

  async createOrder({ bookingCode, amountMinor, currency }) {
    return {
      provider: 'mock',
      providerOrderId: generateCode('MOCKORD'),
      amountMinor,
      currency,
      receipt: bookingCode,
      publicConfig: {
        mode: 'MOCK_SANDBOX',
        note: 'Simulated payment gateway with real HMAC-SHA256 verification.',
      },
    };
  },

  signPayment({ providerOrderId, providerPaymentId }) {
    return hmacSha256(env.PAYMENT_WEBHOOK_SECRET, `${providerOrderId}|${providerPaymentId}`);
  },

  verifySignature({ providerOrderId, providerPaymentId, signature }) {
    const expected = this.signPayment({ providerOrderId, providerPaymentId });
    return timingSafeHexEqual(expected, signature);
  },

  signWebhookPayload(rawBodyString) {
    return hmacSha256(env.PAYMENT_WEBHOOK_SECRET, rawBodyString);
  },

  verifyWebhookSignature(rawBodyString, signatureHeader) {
    if (!signatureHeader) return false;
    const expected = this.signWebhookPayload(rawBodyString);
    return timingSafeHexEqual(expected, String(signatureHeader));
  },

  async createRefund({ providerPaymentId, amountMinor, reason }) {
    return {
      providerRefundId: generateCode('MOCKREF'),
      providerPaymentId,
      amountMinor,
      reason,
      status: 'SUCCEEDED',
    };
  },
};
