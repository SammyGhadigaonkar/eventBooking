import { Router } from 'express';
import {
  initiatePaymentSchema,
  verifyPaymentSchema,
  mockSimulatePaymentSchema,
  refundPaymentSchema,
  BOOKING_STATUS,
  PAYMENT_STATUS,
  REFUND_STATUS,
  ROLES,
  TICKET_STATUS,
} from '@eventpulse/shared';
import { Booking } from '../models/Booking.js';
import { Payment, PaymentTransaction, Refund } from '../models/Payment.js';
import { Ticket } from '../models/Ticket.js';
import { User } from '../models/User.js';
import { env } from '../config/env.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/common.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/http.js';
import { buildMeta, escapeRegex, generateCode, parsePagination } from '../utils/helpers.js';
import { getPaymentProvider } from '../services/payment/index.js';
import { confirmBookingAfterPayment } from '../services/bookingLifecycleService.js';
import { releaseReservedItems, releaseSoldItems } from '../services/inventoryService.js';
import { logAdminAction } from '../services/auditService.js';
import { sendRefundEmail } from '../services/emailService.js';

export const paymentRouter = Router();

// Initiate payment order for a PENDING_PAYMENT booking
paymentRouter.post(
  '/initiate',
  requireAuth,
  validateBody(initiatePaymentSchema),
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.validatedBody.bookingId);
    if (!booking) throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
    if (String(booking.userId) !== String(req.user._id) && req.user.role !== ROLES.ADMIN) {
      throw new ApiError(403, 'FORBIDDEN', 'You do not have access to this booking');
    }
    if (booking.status === BOOKING_STATUS.CONFIRMED) {
      throw new ApiError(409, 'ALREADY_PAID', 'This booking is already confirmed');
    }
    if (booking.status !== BOOKING_STATUS.PENDING_PAYMENT) {
      throw new ApiError(409, 'BOOKING_NOT_PAYABLE', `Cannot pay for booking in status ${booking.status}`);
    }
    if (booking.expiresAt <= new Date()) {
      throw new ApiError(409, 'BOOKING_EXPIRED', 'Your reservation hold has expired. Please rebook.');
    }

    let payment = await Payment.findOne({ bookingId: booking._id });
    const provider = getPaymentProvider();

    if (!payment) {
      const order = await provider.createOrder({
        bookingCode: booking.bookingCode,
        amountMinor: booking.totalMinor,
        currency: booking.currency,
      });
      payment = await Payment.create({
        bookingId: booking._id,
        userId: booking.userId,
        provider: provider.name,
        providerOrderId: order.providerOrderId,
        amountMinor: booking.totalMinor,
        currency: booking.currency,
        status: PAYMENT_STATUS.INITIATED,
      });
    }

    return sendSuccess(res, {
      payment,
      provider: provider.name,
      bookingCode: booking.bookingCode,
      amountMinor: payment.amountMinor,
      currency: payment.currency,
      expiresAt: booking.expiresAt,
    });
  }),
);

// Server-side cryptographic verification endpoint
paymentRouter.post(
  '/verify',
  requireAuth,
  validateBody(verifyPaymentSchema),
  asyncHandler(async (req, res) => {
    const { bookingId, providerOrderId, providerPaymentId, signature } = req.validatedBody;
    const booking = await Booking.findById(bookingId);
    if (!booking) throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
    if (String(booking.userId) !== String(req.user._id) && req.user.role !== ROLES.ADMIN) {
      throw new ApiError(403, 'FORBIDDEN', 'Forbidden');
    }

    const payment = await Payment.findOne({ bookingId, providerOrderId });
    if (!payment) throw new ApiError(404, 'PAYMENT_NOT_FOUND', 'Payment order not found');

    const provider = getPaymentProvider(payment.provider);
    const valid = provider.verifySignature({ providerOrderId, providerPaymentId, signature });
    if (!valid) {
      throw new ApiError(400, 'INVALID_SIGNATURE', 'Payment signature verification failed');
    }

    const confirmed = await confirmBookingAfterPayment({
      bookingId: booking._id,
      payment,
      providerPaymentId,
    });
    const tickets = await Ticket.find({ bookingId: booking._id }).lean();

    return sendSuccess(res, { booking: confirmed, payment, tickets });
  }),
);

/**
 * Mock Sandbox Simulator: exercises the exact HMAC-SHA256 webhook verification path
 * for SUCCESS / FAILED / TIMEOUT outcomes. Disabled outside mock provider mode.
 */
paymentRouter.post(
  '/mock/simulate',
  requireAuth,
  validateBody(mockSimulatePaymentSchema),
  asyncHandler(async (req, res) => {
    if (env.PAYMENT_PROVIDER !== 'mock') {
      throw new ApiError(404, 'NOT_AVAILABLE', 'Mock simulator is disabled in live payment mode');
    }

    const { bookingId, outcome } = req.validatedBody;
    const booking = await Booking.findById(bookingId);
    if (!booking) throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
    if (String(booking.userId) !== String(req.user._id) && req.user.role !== ROLES.ADMIN) {
      throw new ApiError(403, 'FORBIDDEN', 'Forbidden');
    }

    const provider = getPaymentProvider('mock');
    let payment = await Payment.findOne({ bookingId });
    if (!payment) {
      const order = await provider.createOrder({
        bookingCode: booking.bookingCode,
        amountMinor: booking.totalMinor,
        currency: booking.currency,
      });
      payment = await Payment.create({
        bookingId,
        userId: booking.userId,
        provider: 'mock',
        providerOrderId: order.providerOrderId,
        amountMinor: booking.totalMinor,
        currency: booking.currency,
        status: PAYMENT_STATUS.INITIATED,
      });
    }

    const eventId = generateCode('MOCKEVT');
    const paymentId = payment.providerPaymentId || generateCode('MOCKPAY');

    if (outcome === 'SUCCESS') {
      const signature = provider.signPayment({
        providerOrderId: payment.providerOrderId,
        providerPaymentId: paymentId,
      });
      await PaymentTransaction.create({
        paymentId: payment._id,
        providerEventId: eventId,
        eventType: 'payment.captured',
        status: PAYMENT_STATUS.SUCCEEDED,
        payload: { providerOrderId: payment.providerOrderId, providerPaymentId: paymentId, simulated: true },
      });
      const confirmed = await confirmBookingAfterPayment({
        bookingId: booking._id,
        payment,
        providerPaymentId: paymentId,
      });
      const tickets = await Ticket.find({ bookingId: booking._id }).lean();
      return sendSuccess(res, { outcome, signature, booking: confirmed, payment, tickets });
    }

    if (outcome === 'FAILED') {
      payment.status = PAYMENT_STATUS.FAILED;
      payment.failureReason = 'Simulated bank decline';
      await payment.save();
      await PaymentTransaction.create({
        paymentId: payment._id,
        providerEventId: eventId,
        eventType: 'payment.failed',
        status: PAYMENT_STATUS.FAILED,
        payload: { reason: 'Simulated bank decline' },
      });
      return sendSuccess(res, { outcome, payment, booking });
    }

    // TIMEOUT -> expire hold and release inventory immediately
    payment.status = PAYMENT_STATUS.FAILED;
    payment.failureReason = 'Simulated payment timeout';
    await payment.save();
    await PaymentTransaction.create({
      paymentId: payment._id,
      providerEventId: eventId,
      eventType: 'payment.timeout',
      status: PAYMENT_STATUS.FAILED,
      payload: { reason: 'Simulated payment timeout' },
    });
    if (booking.status === BOOKING_STATUS.PENDING_PAYMENT && !booking.inventoryReleased) {
      booking.status = BOOKING_STATUS.EXPIRED;
      booking.inventoryReleased = true;
      await booking.save();
      await releaseReservedItems(booking.items);
    }
    return sendSuccess(res, { outcome, payment, booking });
  }),
);

// Authoritative signed webhook endpoint (expects rawBody attached in app.js)
paymentRouter.post(
  '/webhooks/:provider',
  asyncHandler(async (req, res) => {
    const provider = getPaymentProvider(req.params.provider);
    const sigHeader = req.headers['x-webhook-signature'] || '';
    const rawBody = req.rawBody || JSON.stringify(req.body || {});

    if (!provider.verifyWebhookSignature(rawBody, sigHeader)) {
      throw new ApiError(400, 'INVALID_WEBHOOK_SIGNATURE', 'Webhook signature verification failed');
    }

    const { eventId, eventType, providerOrderId, providerPaymentId } = req.body || {};
    if (!eventId || !providerOrderId) {
      throw new ApiError(400, 'INVALID_WEBHOOK_PAYLOAD', 'Missing eventId or providerOrderId');
    }

    // Idempotency check
    const alreadyProcessed = await PaymentTransaction.findOne({ providerEventId: eventId }).lean();
    if (alreadyProcessed) {
      return sendSuccess(res, { received: true, duplicate: true });
    }

    const payment = await Payment.findOne({ providerOrderId });
    if (!payment) {
      return sendSuccess(res, { received: true, ignored: true });
    }

    await PaymentTransaction.create({
      paymentId: payment._id,
      providerEventId: eventId,
      eventType: eventType || 'payment.event',
      status: eventType === 'payment.captured' ? PAYMENT_STATUS.SUCCEEDED : PAYMENT_STATUS.FAILED,
      payload: req.body,
    });

    if (eventType === 'payment.captured' && providerPaymentId) {
      await confirmBookingAfterPayment({
        bookingId: payment.bookingId,
        payment,
        providerPaymentId,
      });
    } else if (eventType === 'payment.failed') {
      payment.status = PAYMENT_STATUS.FAILED;
      payment.failureReason = req.body.reason || 'Payment failed at gateway';
      await payment.save();
    }

    return sendSuccess(res, { received: true, processed: true });
  }),
);

paymentRouter.get(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const payment = await Payment.findById(req.params.id).populate('bookingId').lean();
    if (!payment) throw new ApiError(404, 'PAYMENT_NOT_FOUND', 'Payment not found');
    if (String(payment.userId) !== String(req.user._id) && req.user.role !== ROLES.ADMIN) {
      throw new ApiError(403, 'FORBIDDEN', 'Forbidden');
    }
    const [transactions, refunds] = await Promise.all([
      PaymentTransaction.find({ paymentId: payment._id }).sort({ createdAt: -1 }).lean(),
      Refund.find({ paymentId: payment._id }).sort({ createdAt: -1 }).lean(),
    ]);
    return sendSuccess(res, { ...payment, transactions, refunds });
  }),
);

// --- Admin Payment Management & Reconciliation ---
export const adminPaymentRouter = Router();
adminPaymentRouter.use(requireAuth, requireRole(ROLES.ADMIN));

adminPaymentRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort, search } = parsePagination(req.query, ['createdAt', 'amountMinor', 'status']);
    const filter = {};
    if (req.query.status && Object.values(PAYMENT_STATUS).includes(req.query.status)) filter.status = req.query.status;
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ providerOrderId: rx }, { providerPaymentId: rx }];
    }

    const [items, total] = await Promise.all([
      Payment.find(filter)
        .populate('userId', 'name email')
        .populate({ path: 'bookingId', select: 'bookingCode status eventId', populate: { path: 'eventId', select: 'title' } })
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Payment.countDocuments(filter),
    ]);
    return sendSuccess(res, items, 200, buildMeta(page, limit, total));
  }),
);

adminPaymentRouter.get(
  '/reports',
  asyncHandler(async (_req, res) => {
    const byStatus = await Payment.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalMinor: { $sum: '$amountMinor' },
          refundedMinor: { $sum: '$refundedMinor' },
        },
      },
    ]);
    const refundsSummary = await Refund.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 }, totalMinor: { $sum: '$amountMinor' } } },
    ]);
    return sendSuccess(res, { byStatus, refundsSummary });
  }),
);

adminPaymentRouter.post(
  '/:id/refund',
  validateBody(refundPaymentSchema),
  asyncHandler(async (req, res) => {
    const payment = await Payment.findById(req.params.id);
    if (!payment) throw new ApiError(404, 'PAYMENT_NOT_FOUND', 'Payment not found');
    if (
      ![PAYMENT_STATUS.SUCCEEDED, PAYMENT_STATUS.PARTIALLY_REFUNDED, PAYMENT_STATUS.RECONCILIATION_REQUIRED].includes(
        payment.status,
      )
    ) {
      throw new ApiError(409, 'NOT_REFUNDABLE', `Payments in status ${payment.status} cannot be refunded`);
    }

    const remainingMinor = payment.amountMinor - payment.refundedMinor;
    const refundAmount = req.validatedBody.amountMinor || remainingMinor;
    if (refundAmount <= 0 || refundAmount > remainingMinor) {
      throw new ApiError(400, 'INVALID_REFUND_AMOUNT', `Refund amount must be between 1 and ${remainingMinor} minor units`);
    }

    const provider = getPaymentProvider(payment.provider);
    const providerRefund = await provider.createRefund({
      providerPaymentId: payment.providerPaymentId || payment.providerOrderId,
      amountMinor: refundAmount,
      reason: req.validatedBody.reason,
    });

    const refund = await Refund.create({
      paymentId: payment._id,
      bookingId: payment.bookingId,
      providerRefundId: providerRefund.providerRefundId,
      amountMinor: refundAmount,
      reason: req.validatedBody.reason,
      status: REFUND_STATUS.SUCCEEDED,
      initiatedBy: req.user._id,
    });

    payment.refundedMinor += refundAmount;
    const isFullRefund = payment.refundedMinor >= payment.amountMinor;
    payment.status = isFullRefund ? PAYMENT_STATUS.REFUNDED : PAYMENT_STATUS.PARTIALLY_REFUNDED;
    await payment.save();

    const booking = await Booking.findById(payment.bookingId);
    if (booking && isFullRefund) {
      booking.status = BOOKING_STATUS.REFUNDED;
      if (!booking.inventoryReleased) {
        await releaseSoldItems(booking.items);
        booking.inventoryReleased = true;
      }
      await booking.save();
      await Ticket.updateMany({ bookingId: booking._id }, { $set: { status: TICKET_STATUS.CANCELLED } });
    }

    const user = await User.findById(payment.userId).lean();
    if (user && booking) {
      sendRefundEmail({
        user,
        bookingCode: booking.bookingCode,
        amountMinor: refundAmount,
        currency: payment.currency,
        reason: req.validatedBody.reason,
      });
    }

    await logAdminAction({
      adminUserId: req.user._id,
      action: 'REFUND_PAYMENT',
      entityType: 'Payment',
      entityId: payment._id,
      metadata: { amountMinor: refundAmount, isFullRefund, reason: req.validatedBody.reason },
    });

    return sendSuccess(res, { refund, payment }, 201);
  }),
);
