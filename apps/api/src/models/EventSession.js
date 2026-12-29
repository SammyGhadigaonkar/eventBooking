import mongoose from 'mongoose';
import { SESSION_STATUS } from '@eventpulse/shared';

const eventSessionSchema = new mongoose.Schema(
  {
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    label: { type: String, required: true, trim: true, maxlength: 120 },
    startTime: { type: Date, required: true, index: true },
    endTime: { type: Date, required: true },
    capacity: { type: Number, required: true, min: 1 },
    status: { type: String, enum: Object.values(SESSION_STATUS), default: SESSION_STATUS.OPEN, index: true },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

eventSessionSchema.index({ eventId: 1, startTime: 1, deletedAt: 1 });

export const EventSession = mongoose.model('EventSession', eventSessionSchema);
