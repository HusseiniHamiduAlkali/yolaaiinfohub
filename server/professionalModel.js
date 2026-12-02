const mongoose = require('mongoose');

const professionalSchema = new mongoose.Schema({
  slug: { type: String, required: true, trim: true, lowercase: true, unique: true },
  displayName: { type: String, required: true, trim: true, maxlength: 160 },
  // Mixed permits legacy English strings as well as `{ en, ha, ... }` maps.
  // The API always writes localized maps for editorial copy and keeps scalar
  // identity/filter fields (name, category, area, contacts) unchanged.
  profession: { type: mongoose.Schema.Types.Mixed, required: true },
  bio: { type: mongoose.Schema.Types.Mixed, default: '' },
  category: { type: String, required: true, trim: true, index: true },
  serviceTags: { type: [mongoose.Schema.Types.Mixed], default: [] },
  postcode: { type: String, trim: true, maxlength: 40, default: '' },
  services: {
    type: [{ name: { type: mongoose.Schema.Types.Mixed }, price: { type: mongoose.Schema.Types.Mixed, default: '' } }],
    default: []
  },
  areas: { type: [String], default: [] },
  languages: { type: [String], default: [] },
  yearsExperience: { type: Number, min: 0, max: 100, default: 0 },
  pricing: {
    label: { type: mongoose.Schema.Types.Mixed, default: '' },
    from: { type: Number, min: 0 },
    to: { type: Number, min: 0 },
    currency: { type: String, trim: true, default: 'NGN' }
  },
  availability: { type: String, enum: ['available', 'busy', 'closed'], default: 'available', index: true },
  hours: { type: mongoose.Schema.Types.Mixed, default: '' },
  image: { type: String, trim: true, default: '' },
  contact: {
    phone: { type: String, trim: true, default: '' },
    whatsapp: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, lowercase: true, default: '' },
    website: { type: String, trim: true, default: '' }
  },
  verificationStatus: { type: String, enum: ['unverified', 'pending', 'verified'], default: 'unverified', index: true },
  verifiedAt: Date,
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  ratingAverage: { type: Number, min: 0, max: 5, default: 0 },
  reviewCount: { type: Number, min: 0, default: 0 },
  reviews: {
    type: [{
      reviewer: { type: String, trim: true, maxlength: 120 },
      rating: { type: Number, min: 1, max: 5 },
      date: { type: String, trim: true, maxlength: 40 },
      comment: { type: mongoose.Schema.Types.Mixed }
    }],
    default: []
  },
  status: { type: String, enum: ['draft', 'pending', 'published', 'rejected', 'suspended'], default: 'draft', index: true },
  legacySource: { type: String, trim: true, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true, strict: true });

professionalSchema.index({ status: 1, category: 1, areas: 1, ratingAverage: -1 });
// Preserve the collection's existing single MongoDB text-index definition.
// Localized fields are also queried through bounded regex paths in the API,
// avoiding a second text-index migration on production databases.
professionalSchema.index({ displayName: 'text', profession: 'text', bio: 'text', serviceTags: 'text', areas: 'text' });

module.exports = mongoose.models.Professional || mongoose.model('Professional', professionalSchema);
