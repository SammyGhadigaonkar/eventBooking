import mongoose from 'mongoose';
import { BOOKING_STATUS, DEFAULT_CURRENCY } from '@eventpulse/shared';

const bookingItemSchema = new mongoose.Schema(
  {
    ticketTypeId: { type: mongoose.Schema.Types.ObjectId, ref: 'TicketType', required: true },
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPriceMinor: { type: Number, required: true, min: 0 },
    lineTotalMinor: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: { type: String, required: true, unique: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'EventSession', required: true, index: true },
    items: { type: [bookingItemSchema], required: true },
    subtotalMinor: { type: Number, required: true, min: 0 },
    feeMinor: { type: Number, required: true, min: 0 },
    taxMinor: { type: Number, required: true, min: 0 },
    totalMinor: { type: Number, required: true, min: 0 },
    currency: { type: String, default: DEFAULT_CURRENCY },
    status: { type: String, enum: Object.values(BOOKING_STATUS), default: BOOKING_STATUS.PENDING_PAYMENT, index: true },
    idempotencyKey: { type: String, unique: true, sparse: true },
    expiresAt: { type: Date, required: true, index: true },
    confirmedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    cancelReason: { type: String, default: '' },
    inventoryReleased: { type: Boolean, default: false },
  },
  { timestamps: true },
);

bookingSchema.index({ status: 1, expiresAt: 1 });
bookingSchema.index({ userId: 1, createdAt: -1 });

export const Booking = mongoose.model('Booking', bookingSchema);
