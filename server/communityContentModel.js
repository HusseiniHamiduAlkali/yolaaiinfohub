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

const organizationDetailSchema = new mongoose.Schema({
  acronym: { type: String, trim: true, default: '' },
  type: { type: String, trim: true, default: '' },
  foundedYear: Number,
  registration: { type: String, trim: true, default: '' },
  mission: { type: String, trim: true, default: '' },
  about: [String],
  focus: [{ icon: String, label: String }],
  leaders: [{ name: String, role: String, image: String }],
  impact: [{ value: String, label: String }],
  hours: { type: String, trim: true, default: '' }
}, { _id: false, strict: true });

const programDetailSchema = new mongoose.Schema({
  type: { type: String, trim: true, default: '' },
  host: { type: String, trim: true, default: '' },
  lead: { type: String, trim: true, default: '' },
  startDate: Date,
  duration: { type: String, trim: true, default: '' },
  schedule: { type: String, trim: true, default: '' },
  venue: { type: String, trim: true, default: '' },
  fee: { type: String, trim: true, default: '' },
  ageRange: { type: String, trim: true, default: '' },
  seats: Number,
  filled: Number,
  curriculum: [{ period: String, title: String, description: String }],
  eligibility: [String],
  mentors: [{ name: String, role: String, image: String }]
}, { _id: false, strict: true });

const eventDetailSchema = new mongoose.Schema({
  type: { type: String, trim: true, default: '' },
  startDate: Date,
  endDate: Date,
  durationDays: Number,
  venue: { type: String, trim: true, default: '' },
  price: { type: String, trim: true, default: '' },
  host: { type: String, trim: true, default: '' },
  agenda: [{ day: Number, time: String, title: String, type: { type: String } }],
  speakers: [{ name: String, role: String, image: String }],
  faq: [{ question: String, answer: String }]
}, { _id: false, strict: true });

const stationDetailSchema = new mongoose.Schema({
  stationType: { type: String, trim: true, default: '' },
  establishedYear: Number,
  tagline: { type: String, trim: true, default: '' },
  frequencies: [{ band: String, value: String }],
  schedule: [{ time: String, title: String, language: String }],
  presenters: [{ name: String, role: String, image: String }],
  coverage: [String],
  contactLines: [{ icon: String, label: String, value: String }]
}, { _id: false, strict: true });

const initiativeDetailSchema = new mongoose.Schema({
  type: { type: String, trim: true, default: '' },
  lead: { type: String, trim: true, default: '' },
  sdgs: [Number],
  progress: Number,
  kpis: [{ icon: String, value: String, label: String }],
  targets: [{ label: String, current: Number, target: Number }],
  phases: [{ title: String, date: String, status: String }],
  partners: [String],
  beforeImage: String,
  afterImage: String
}, { _id: false, strict: true });

const announcementDetailSchema = new mongoose.Schema({
  priority: { type: String, trim: true, default: '' },
  issuingDepartment: { type: String, trim: true, default: '' },
  reference: { type: String, trim: true, default: '' },
  validFrom: Date,
  validTo: Date,
  affectedAreas: [String],
  verified: Boolean,
  keyPoints: [String],
  actions: [String],
  attachments: [{ name: String, type: { type: String }, size: String, url: String }],
  contactPoints: [{ name: String, role: String, phone: String, whatsapp: Boolean }]
}, { _id: false, strict: true });

const newsDetailSchema = new mongoose.Schema({
  section: { type: String, trim: true, default: '' },
  kicker: { type: String, trim: true, default: '' },
  updatedAt: Date,
  takeaways: [String],
  bodyBlocks: [{
    type: { type: String, enum: ['p', 'h3', 'quote', 'stat'], required: true },
    text: { type: String, trim: true, required: true },
    detail: { type: String, trim: true, default: '' }
  }],
  readMinutes: Number,
  views: Number,
  likes: Number,
  verified: { type: Boolean, default: true },
  authorDesk: { type: String, trim: true, default: '' },
  authorAvatar: { type: String, trim: true, default: '' },
  authorBio: { type: String, trim: true, default: '' },
  authorBeat: { type: String, trim: true, default: '' },
  authorEmail: { type: String, trim: true, default: '' },
  authorSocial: { type: String, trim: true, default: '' }
}, { _id: false, strict: true });

const healthDetailSchema = new mongoose.Schema({
  providerType: { type: String, trim: true, default: '' },
  services: [String],
  hours: { type: String, trim: true, default: '' },
  emergencyPhone: { type: String, trim: true, default: '' },
  eligibility: { type: String, trim: true, default: '' },
  facilities: [String]
}, { _id: false, strict: true });

const agriculturalServiceDetailSchema = new mongoose.Schema({
  serviceType: { type: String, trim: true, default: '' },
  provider: { type: String, trim: true, default: '' },
  services: [String],
  coverage: [String],
  hours: { type: String, trim: true, default: '' },
  eligibility: { type: String, trim: true, default: '' }
}, { _id: false, strict: true });

const categoryDetailsSchema = new mongoose.Schema({
  announcement: announcementDetailSchema,
  news: newsDetailSchema,
  organization: organizationDetailSchema,
  program: programDetailSchema,
  event: eventDetailSchema,
  station: stationDetailSchema,
  initiative: initiativeDetailSchema,
  health: healthDetailSchema,
  agriculturalService: agriculturalServiceDetailSchema
}, { _id: false, strict: true });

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
  details: { type: categoryDetailsSchema, default: () => ({}) },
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
