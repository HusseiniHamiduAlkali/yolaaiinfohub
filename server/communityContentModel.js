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
  // Mixed keeps legacy string values readable and permits a localized object.
  alt: { type: mongoose.Schema.Types.Mixed, default: '' },
  caption: { type: localizedTextSchema, default: () => ({}) },
  credit: { type: String, trim: true, default: '' },
  width: Number,
  height: Number
}, { _id: false });

const linkSchema = new mongoose.Schema({
  label: { type: mongoose.Schema.Types.Mixed, default: '' },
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
  type: { type: mongoose.Schema.Types.Mixed, default: '' },
  foundedYear: Number,
  registration: { type: String, trim: true, default: '' },
  mission: { type: mongoose.Schema.Types.Mixed, default: '' },
  about: [mongoose.Schema.Types.Mixed],
  focus: [{ icon: String, label: mongoose.Schema.Types.Mixed }],
  leaders: [{ name: String, role: mongoose.Schema.Types.Mixed, image: String }],
  impact: [{ value: String, label: mongoose.Schema.Types.Mixed }],
  hours: { type: mongoose.Schema.Types.Mixed, default: '' }
}, { _id: false, strict: true });

const programDetailSchema = new mongoose.Schema({
  type: { type: mongoose.Schema.Types.Mixed, default: '' },
  host: { type: mongoose.Schema.Types.Mixed, default: '' },
  lead: { type: String, trim: true, default: '' },
  startDate: Date,
  duration: { type: mongoose.Schema.Types.Mixed, default: '' },
  schedule: { type: mongoose.Schema.Types.Mixed, default: '' },
  venue: { type: mongoose.Schema.Types.Mixed, default: '' },
  fee: { type: mongoose.Schema.Types.Mixed, default: '' },
  ageRange: { type: mongoose.Schema.Types.Mixed, default: '' },
  seats: Number,
  filled: Number,
  curriculum: [{ period: String, title: mongoose.Schema.Types.Mixed, description: mongoose.Schema.Types.Mixed }],
  eligibility: [mongoose.Schema.Types.Mixed],
  mentors: [{ name: String, role: mongoose.Schema.Types.Mixed, image: String }]
}, { _id: false, strict: true });

const eventDetailSchema = new mongoose.Schema({
  type: { type: mongoose.Schema.Types.Mixed, default: '' },
  startDate: Date,
  endDate: Date,
  durationDays: Number,
  venue: { type: mongoose.Schema.Types.Mixed, default: '' },
  price: { type: mongoose.Schema.Types.Mixed, default: '' },
  host: { type: mongoose.Schema.Types.Mixed, default: '' },
  agenda: [{ day: Number, time: String, title: mongoose.Schema.Types.Mixed, type: { type: mongoose.Schema.Types.Mixed } }],
  speakers: [{ name: String, role: mongoose.Schema.Types.Mixed, image: String }],
  faq: [{ question: mongoose.Schema.Types.Mixed, answer: mongoose.Schema.Types.Mixed }]
}, { _id: false, strict: true });

const stationDetailSchema = new mongoose.Schema({
  stationType: { type: mongoose.Schema.Types.Mixed, default: '' },
  establishedYear: Number,
  tagline: { type: mongoose.Schema.Types.Mixed, default: '' },
  frequencies: [{ band: String, value: String }],
  schedule: [{ time: String, title: mongoose.Schema.Types.Mixed, language: mongoose.Schema.Types.Mixed }],
  presenters: [{ name: String, role: mongoose.Schema.Types.Mixed, image: String }],
  coverage: [mongoose.Schema.Types.Mixed],
  contactLines: [{ icon: String, label: mongoose.Schema.Types.Mixed, value: String }]
}, { _id: false, strict: true });

const initiativeDetailSchema = new mongoose.Schema({
  type: { type: mongoose.Schema.Types.Mixed, default: '' },
  lead: { type: mongoose.Schema.Types.Mixed, default: '' },
  sdgs: [Number],
  progress: Number,
  kpis: [{ icon: String, value: String, label: mongoose.Schema.Types.Mixed }],
  targets: [{ label: mongoose.Schema.Types.Mixed, current: Number, target: Number }],
  phases: [{ title: mongoose.Schema.Types.Mixed, date: String, status: mongoose.Schema.Types.Mixed }],
  partners: [mongoose.Schema.Types.Mixed],
  beforeImage: String,
  afterImage: String
}, { _id: false, strict: true });

const announcementDetailSchema = new mongoose.Schema({
  priority: { type: mongoose.Schema.Types.Mixed, default: '' },
  issuingDepartment: { type: mongoose.Schema.Types.Mixed, default: '' },
  reference: { type: String, trim: true, default: '' },
  validFrom: Date,
  validTo: Date,
  affectedAreas: [mongoose.Schema.Types.Mixed],
  verified: Boolean,
  keyPoints: [mongoose.Schema.Types.Mixed],
  actions: [mongoose.Schema.Types.Mixed],
  attachments: [{ name: String, type: { type: String }, size: String, url: String }],
  contactPoints: [{ name: String, role: mongoose.Schema.Types.Mixed, phone: String, whatsapp: Boolean }]
}, { _id: false, strict: true });

const newsDetailSchema = new mongoose.Schema({
  section: { type: mongoose.Schema.Types.Mixed, default: '' },
  kicker: { type: mongoose.Schema.Types.Mixed, default: '' },
  updatedAt: Date,
  takeaways: [mongoose.Schema.Types.Mixed],
  bodyBlocks: [{
    type: { type: String, enum: ['p', 'h3', 'quote', 'stat'], required: true },
    text: { type: mongoose.Schema.Types.Mixed, required: true },
    detail: { type: mongoose.Schema.Types.Mixed, default: '' }
  }],
  readMinutes: Number,
  views: Number,
  likes: Number,
  verified: { type: Boolean, default: true },
  authorDesk: { type: mongoose.Schema.Types.Mixed, default: '' },
  authorAvatar: { type: String, trim: true, default: '' },
  authorBio: { type: mongoose.Schema.Types.Mixed, default: '' },
  authorBeat: { type: mongoose.Schema.Types.Mixed, default: '' },
  authorEmail: { type: String, trim: true, default: '' },
  authorSocial: { type: String, trim: true, default: '' }
}, { _id: false, strict: true });

const healthDetailSchema = new mongoose.Schema({
  providerType: { type: mongoose.Schema.Types.Mixed, default: '' },
  services: [mongoose.Schema.Types.Mixed],
  hours: { type: mongoose.Schema.Types.Mixed, default: '' },
  emergencyPhone: { type: String, trim: true, default: '' },
  eligibility: { type: mongoose.Schema.Types.Mixed, default: '' },
  facilities: [mongoose.Schema.Types.Mixed]
}, { _id: false, strict: true });

const agriculturalServiceDetailSchema = new mongoose.Schema({
  serviceType: { type: mongoose.Schema.Types.Mixed, default: '' },
  provider: { type: mongoose.Schema.Types.Mixed, default: '' },
  services: [mongoose.Schema.Types.Mixed],
  coverage: [mongoose.Schema.Types.Mixed],
  hours: { type: mongoose.Schema.Types.Mixed, default: '' },
  eligibility: { type: mongoose.Schema.Types.Mixed, default: '' }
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
  // Tags and audience labels appear as public chips; support legacy strings
  // and translated `{ en, ha, ... }` values.
  tags: { type: [mongoose.Schema.Types.Mixed], default: [] },
  source: { type: String, trim: true, default: '' },
  author: { type: String, trim: true, default: '' },
  audience: { type: [mongoose.Schema.Types.Mixed], default: [] },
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
