import mongoose from 'mongoose';

const eventCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true, maxlength: 60 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: '', trim: true, maxlength: 240 },
    icon: { type: String, default: 'sparkles', trim: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export const EventCategory = mongoose.model('EventCategory', eventCategorySchema);
