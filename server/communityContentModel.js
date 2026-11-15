const mongoose = require('mongoose');
const { COMMUNITY_CATEGORY_IDS, LEGACY_COMMUNITY_CATEGORIES } = require('./communityCategories');

const localizedTextSchema = new mongoose.Schema({
  en: { type: String, trim: true, default: '' },
  ha: { type: String, trim: true, default: '' },
  ff: { type: String, trim: true, default: '' },
  yo: { type: String, trim: true, default: '' },
  ig: { type: String, trim: true, default: '' },
  pcm: { type: String, trim: true, default: '' },
  ar: { type: String, trim: true, default: '' },
  fr: { type: String, trim: true, default: '' }
}, { _id: false });

const imageAssetSchema = new mongoose.Schema({
  url: { type: String, trim: true, default: '' },
  alt: { type: String, trim: true, default: '' },
  caption: { type: localizedTextSchema, default: () => ({}) },
  credit: { type: String, trim: true, default: '' },
  width: Number,
  height: Number
}, { _id: false });

const linkSchema = new mongoose.Schema({
  label: { type: String, trim: true, default: '' },
  url: { type: String, trim: true, default: '' }
}, { _id: false });

const locationSchema = new mongoose.Schema({
  name: { type: String, trim: true, default: '' },
  address: { type: String, trim: true, default: '' },
  state: { type: String, trim: true, default: 'Adamawa' },
  lga: { type: String, trim: true, default: 'Yola' },
  latitude: Number,
  longitude: Number
}, { _id: false });

const contactSchema = new mongoose.Schema({
  phone: { type: String, trim: true, default: '' },
  email: { type: String, trim: true, default: '' },
  website: { type: String, trim: true, default: '' }
}, { _id: false });

const communityContentSchema = new mongoose.Schema({
  contentType: {
    type: String,
    enum: ['announcement', 'news', 'bulletin'],
    required: true,
    index: true,
    trim: true,
    lowercase: true
  },
  slug: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    unique: true,
    index: true,
    minlength: 3
  },
  title: { type: localizedTextSchema, required: true },
  excerpt: { type: localizedTextSchema, default: () => ({}) },
  summary: { type: localizedTextSchema, default: () => ({}) },
  body: { type: localizedTextSchema, default: () => ({}) },
  image: { type: imageAssetSchema, default: () => ({}) },
  gallery: { type: [imageAssetSchema], default: [] },
  category: {
    type: String,
    enum: [...COMMUNITY_CATEGORY_IDS, ...Object.keys(LEGACY_COMMUNITY_CATEGORIES), 'community'],
    trim: true,
    lowercase: true,
    default: 'community-announcements'
  },
  tags: { type: [String], default: [] },
  source: { type: String, trim: true, default: '' },
  author: { type: String, trim: true, default: '' },
  audience: { type: [String], default: [] },
  featured: { type: Boolean, default: false, index: true },
  headline: { type: Boolean, default: false },
  publishedAt: { type: Date, default: Date.now, index: true },
  eventDate: Date,
  expiresAt: Date,
  location: { type: locationSchema, default: () => ({}) },
  contact: { type: contactSchema, default: () => ({}) },
  links: { type: [linkSchema], default: [] },
  status: {
    type: String,
    enum: ['draft', 'scheduled', 'published', 'archived'],
    default: 'draft',
    index: true
  },
  published: { type: Boolean, default: false, index: true },
  sortOrder: { type: Number, default: 0 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true, strict: true });

communityContentSchema.index({ contentType: 1, status: 1, published: 1, publishedAt: -1 });
communityContentSchema.index({ category: 1, status: 1, published: 1, publishedAt: -1 });
communityContentSchema.index({ 'title.en': 'text', 'excerpt.en': 'text', 'body.en': 'text', source: 'text', author: 'text', tags: 'text' });

module.exports = mongoose.models.CommunityContent || mongoose.model('CommunityContent', communityContentSchema);
