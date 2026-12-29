# Payment Workflow

## Provider Abstraction
`apps/api/src/services/payment/` defines a clean provider adapter contract:
- `createOrder({ booking, amountMinor, currency })`
- `verifySignature({ orderId, paymentId, signature })`
- `verifyWebhookSignature(rawBody, signatureHeader)`
- `refundPayment({ providerPaymentId, amountMinor, reason })`

Currently active provider: **`mock`** (`mockPaymentProvider.js`), using real **HMAC-SHA256** signatures so the exact security flow of Razorpay/Stripe is exercised end-to-end.

## Core Security Rules
1. Frontend never marks a booking as paid.
2. Backend creates the order using DB-computed `totalMinor`.
3. Both `/payments/verify` and `/payments/webhooks/:provider` verify cryptographic HMAC-SHA256 signatures using `timingSafeEqual`.
4. Webhook idempotency is enforced via unique `PaymentTransaction.providerEventId`.
5. No raw card details ever touch our backend or database.
6. Late payment success arriving after booking expiration is logged cleanly (`PaymentTransaction`) and either re-acquires stock if still available or flags `RECONCILIATION_REQUIRED` for refund.

## Switching to Razorpay or Stripe Later
1. Implement `razorpayProvider.js` or `stripeProvider.js` matching the adapter methods.
2. Register it in `payment/index.js` and set `PAYMENT_PROVIDER=razorpay|stripe` + keys in `.env`.
3. Booking, webhook idempotency, ticket generation, and admin refund code remain unchanged.
