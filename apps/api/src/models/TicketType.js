import mongoose from 'mongoose';
import { DEFAULT_CURRENCY } from '@eventpulse/shared';

const ticketTypeSchema = new mongoose.Schema(
  {
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'EventSession', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, default: '', trim: true, maxlength: 300 },
    priceMinor: { type: Number, required: true, min: 0 },
    currency: { type: String, default: DEFAULT_CURRENCY, uppercase: true },
    totalQuantity: { type: Number, required: true, min: 1 },
    reservedQuantity: { type: Number, default: 0, min: 0 },
    soldQuantity: { type: Number, default: 0, min: 0 },
    maxPerBooking: { type: Number, default: 10, min: 1, max: 20 },
    isActive: { type: Boolean, default: true, index: true },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

ticketTypeSchema.virtual('availableQuantity').get(function () {
  return Math.max(0, this.totalQuantity - (this.reservedQuantity + this.soldQuantity));
});

export const TicketType = mongoose.model('TicketType', ticketTypeSchema);
