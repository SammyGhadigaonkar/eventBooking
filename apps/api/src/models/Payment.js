import mongoose from 'mongoose';
import { DEFAULT_CURRENCY, PAYMENT_STATUS, REFUND_STATUS } from '@eventpulse/shared';

const paymentSchema = new mongoose.Schema(
  {
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    provider: { type: String, required: true, default: 'mock' },
    providerOrderId: { type: String, required: true, unique: true },
    providerPaymentId: { type: String, unique: true, sparse: true },
    amountMinor: { type: Number, required: true, min: 0 },
    refundedMinor: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: DEFAULT_CURRENCY },
    status: { type: String, enum: Object.values(PAYMENT_STATUS), default: PAYMENT_STATUS.INITIATED, index: true },
    verifiedAt: { type: Date, default: null },
    failureReason: { type: String, default: '' },
  },
  { timestamps: true },
);

const paymentTransactionSchema = new mongoose.Schema(
  {
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment', required: true, index: true },
    providerEventId: { type: String, required: true, unique: true },
    eventType: { type: String, required: true },
    status: { type: String, required: true },
    payload: { type: mongoose.Schema.Types.Mixed, default: {} },
    processedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

const refundSchema = new mongoose.Schema(
  {
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment', required: true, index: true },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    providerRefundId: { type: String, required: true, unique: true },
    amountMinor: { type: Number, required: true, min: 1 },
    reason: { type: String, default: '' },
    status: { type: String, enum: Object.values(REFUND_STATUS), default: REFUND_STATUS.PENDING },
    initiatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

export const Payment = mongoose.model('Payment', paymentSchema);
export const PaymentTransaction = mongoose.model('PaymentTransaction', paymentTransactionSchema);
export const Refund = mongoose.model('Refund', refundSchema);
