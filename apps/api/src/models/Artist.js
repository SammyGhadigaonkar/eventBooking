import mongoose from 'mongoose';

const artistSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    genre: { type: String, default: '', trim: true, index: true },
    bio: { type: String, default: '', maxlength: 2000 },
    imageUrl: { type: String, default: '' },
    socialLinks: {
      instagram: { type: String, default: '' },
      spotify: { type: String, default: '' },
      youtube: { type: String, default: '' },
      website: { type: String, default: '' },
    },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

artistSchema.index({ name: 'text', genre: 'text' });

export const Artist = mongoose.model('Artist', artistSchema);
