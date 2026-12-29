import mongoose from 'mongoose';
import { EVENT_MODES, EVENT_STATUS } from '@eventpulse/shared';

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    summary: { type: String, required: true, trim: true, maxlength: 300 },
    description: { type: String, required: true, trim: true, maxlength: 6000 },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'EventCategory', required: true, index: true },
    locationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Location', default: null, index: true },
    artistIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Artist' }],
    mode: { type: String, enum: Object.values(EVENT_MODES), default: EVENT_MODES.OFFLINE, index: true },
    onlineUrl: { type: String, default: '' },
    images: { type: [String], default: [] },
    status: { type: String, enum: Object.values(EVENT_STATUS), default: EVENT_STATUS.DRAFT, index: true },
    isFeatured: { type: Boolean, default: false, index: true },
    isPopular: { type: Boolean, default: false, index: true },
    tags: { type: [String], default: [] },
    language: { type: String, default: 'English' },
    ageLimit: { type: String, default: 'All ages' },
    durationMinutes: { type: Number, default: 120 },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

eventSchema.index({ status: 1, isFeatured: 1, deletedAt: 1 });
eventSchema.index({ status: 1, isPopular: 1, deletedAt: 1 });
eventSchema.index(
  { title: 'text', summary: 'text', tags: 'text' },
  { language_override: 'searchLanguage' },
);

export const Event = mongoose.model('Event', eventSchema);
