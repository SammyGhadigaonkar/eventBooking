import mongoose from 'mongoose';

const locationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    venueName: { type: String, required: true, trim: true, maxlength: 140 },
    addressLine: { type: String, required: true, trim: true, maxlength: 240 },
    city: { type: String, required: true, trim: true, index: true },
    state: { type: String, default: '', trim: true },
    country: { type: String, default: 'India', trim: true },
    postalCode: { type: String, default: '', trim: true },
    mapUrl: { type: String, default: '', trim: true },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    capacity: { type: Number, default: null },
    imageUrl: { type: String, default: '' },
    description: { type: String, default: '', maxlength: 1000 },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

locationSchema.index({ name: 'text', venueName: 'text', city: 'text' });

export const Location = mongoose.model('Location', locationSchema);
