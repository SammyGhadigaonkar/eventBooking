import mongoose from 'mongoose';
import { TICKET_STATUS } from '@eventpulse/shared';

const ticketSchema = new mongoose.Schema(
  {
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    ticketTypeId: { type: mongoose.Schema.Types.ObjectId, ref: 'TicketType', required: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'EventSession', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    ticketCode: { type: String, required: true, unique: true, index: true },
    ticketTypeName: { type: String, required: true },
    qrDataUrl: { type: String, required: true },
    status: { type: String, enum: Object.values(TICKET_STATUS), default: TICKET_STATUS.VALID },
    checkedInAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const Ticket = mongoose.model('Ticket', ticketSchema);
