import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

// Every document carries a readable string `id`; `_id` is hidden from the API.
const baseOptions = {
  versionKey: false,
  toJSON: {
    virtuals: false,
    transform(_doc, ret) {
      delete ret._id;
      return ret;
    },
  },
};

const marketSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    area: { type: String, default: "Yola" },
    lga: { type: String, default: "" },
    address: { type: String, default: "" },
    lat: Number,
    lng: Number,
    marketDay: { type: String, default: null },
    grainMeasure: { type: String, default: null },
    grainSack: { type: String, default: null },
    openingHours: { type: String, default: "Not provided" },
    description: { type: String, default: "" },
    phone: String,
    categories: { type: [String], default: [] },
    marketType: { type: String, default: "General" },
    specializations: { type: [String], default: [] },
    active: { type: Boolean, default: true },
    catalogueManaged: { type: Boolean, default: false },
    createdAt: { type: String, default: () => new Date().toISOString() },
    updatedAt: { type: String, default: () => new Date().toISOString() },
  },
  baseOptions,
);

const commoditySchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    englishName: { type: String, default: "" },
    localName: { type: String, default: "" },
    category: { type: String, default: "Food" },
    categoryId: { type: String, default: "" },
    categoryIds: { type: [String], default: [] },
    subcategory: { type: String, default: "" },
    description: { type: String, default: "" },
    units: { type: [String], default: ["kg"] },
    defaultUnit: { type: String, default: "kg" },
    variants: { type: [String], default: [] },
    aliases: { type: [String], default: [] },
    image: { type: String, default: "" },
    icon: { type: String, default: "basket" },
    active: { type: Boolean, default: true },
    createdAt: { type: String, default: () => new Date().toISOString() },
    updatedAt: { type: String, default: () => new Date().toISOString() },
  },
  baseOptions,
);

const categorySchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    description: { type: String, default: "" },
    icon: { type: String, default: "basket-shopping" },
    sortOrder: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
    createdAt: { type: String, default: () => new Date().toISOString() },
    updatedAt: { type: String, default: () => new Date().toISOString() },
  },
  baseOptions,
);

const marketCommoditySchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    marketId: { type: String, required: true, index: true },
    commodityId: { type: String, required: true, index: true },
    availability: { type: String, enum: ["available", "not_sold", "temporarily_unavailable", "seasonal", "unknown"], default: "unknown" },
    units: { type: [String], default: [] },
    notes: { type: String, default: "" },
    updatedAt: { type: String, default: () => new Date().toISOString() },
  },
  baseOptions,
);
marketCommoditySchema.index({ marketId: 1, commodityId: 1 }, { unique: true });

const priceSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    commodityId: { type: String, required: true, index: true },
    marketId: { type: String, required: true, index: true },
    variety: { type: String, default: "" },
    unit: { type: String, default: "kg" },
    price: { type: Number, required: true },
    priceType: { type: String, enum: ["retail", "wholesale"], default: "retail", index: true },
    minPrice: Number,
    maxPrice: Number,
    date: { type: String, required: true, index: true },
    source: { type: String, default: "Market survey" },
    submittedBy: { type: String, default: "DealzInfo field team" },
    notes: { type: String, default: "" },
    livestock: { type: Schema.Types.Mixed, default: null },
    status: {
      type: String,
      enum: ["VERIFIED", "PENDING", "OUTDATED", "COMMUNITY SUBMITTED"],
      default: "VERIFIED",
    },
    lastVerifiedAt: String,
    demo: { type: Boolean, default: false },
  },
  baseOptions,
);

const businessSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    category: { type: String, default: "Other" },
    description: { type: String, default: "" },
    area: { type: String, default: "Yola" },
    address: { type: String, default: "" },
    lat: { type: Number, default: 9.2035 },
    lng: { type: Number, default: 12.4954 },
    phone: String,
    whatsapp: String,
    openingHours: { type: String, default: "Not provided" },
    products: { type: [String], default: [] },
    verified: { type: Boolean, default: false },
    hours: { type: Schema.Types.Mixed, default: null },
    ownerCode: { type: String, default: null },
    ownerName: String,
    ownerPhone: String,
    approved: { type: Boolean, default: false },
    createdAt: { type: String, default: () => new Date().toISOString() },
  },
  baseOptions,
);

const submissionSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    kind: { type: String, enum: ["price", "business", "correction"], required: true },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "clarification"],
      default: "pending",
    },
    submittedBy: { type: String, default: "Anonymous" },
    contact: String,
    note: String,
    moderatorNote: String,
    payload: { type: Schema.Types.Mixed, default: {} },
    photos: { type: [String], default: [] },
    createdAt: { type: String, default: () => new Date().toISOString() },
  },
  baseOptions,
);

const announcementSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    kind: { type: String, enum: ["announcement", "notice", "alert"], default: "announcement" },
    title: { type: String, required: true },
    body: { type: String, default: "" },
    featured: { type: Boolean, default: false },
    createdAt: { type: String, default: () => new Date().toISOString() },
  },
  baseOptions,
);

// Single document holding site-wide settings such as featured entities.
const settingsSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: "site" },
    featuredMarkets: { type: [String], default: [] },
    featuredBusinesses: { type: [String], default: [] },
    streetRates: { type: [{ code: String, rate: Number, updatedAt: String, _id: false }], default: [] },
    farePerKm: { type: Schema.Types.Mixed, default: {} },
    marketDays: { type: Schema.Types.Mixed, default: {} },
  },
  baseOptions,
);

export const Market = models.DealzMarket ?? model("DealzMarket", marketSchema, "markets");
export const Commodity = models.DealzCommodity ?? model("DealzCommodity", commoditySchema, "commodities");
export const Category = models.DealzCategory ?? model("DealzCategory", categorySchema, "categories");
export const MarketCommodity = models.DealzMarketCommodity ?? model("DealzMarketCommodity", marketCommoditySchema, "market_commodities");
export const Price = models.DealzPrice ?? model("DealzPrice", priceSchema, "prices");
export const Business = models.DealzBusiness ?? model("DealzBusiness", businessSchema, "businesses");
export const Submission = models.DealzSubmission ?? model("DealzSubmission", submissionSchema, "submissions");
export const Announcement = models.DealzAnnouncement ?? model("DealzAnnouncement", announcementSchema, "announcements");
export const Settings = models.DealzSettings ?? model("DealzSettings", settingsSchema, "settings");

const created = { createdAt: { type: String, default: () => new Date().toISOString() } };
const st = { status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending", index: true } };
const reviewSchema = new Schema({ id: { type: String, required: true, unique: true }, businessId: { type: String, index: true }, name: String, rating: { type: Number, min: 1, max: 5 }, comment: String, ...st, ...created }, baseOptions);
const claimSchema = new Schema({ id: { type: String, required: true, unique: true }, businessId: String, name: String, phone: String, proof: String, ...st, ...created }, baseOptions);
const ownerEditSchema = new Schema({ id: { type: String, required: true, unique: true }, businessId: String, changes: { type: Schema.Types.Mixed, default: {} }, ...st, ...created }, baseOptions);
const eventSchema = new Schema({ id: { type: String, required: true, unique: true }, title: String, date: String, marketId: String, note: String, ...created }, baseOptions);
const rateSnapshotSchema = new Schema({ date: { type: String, unique: true }, rates: { type: Schema.Types.Mixed } }, baseOptions);
const analyticsSchema = new Schema({ type: String, page: String, value: String, day: { type: String, index: true } }, { ...baseOptions, timestamps: false });

export const Review = models.DealzReview ?? model("DealzReview", reviewSchema, "dealz_reviews");
export const Claim = models.DealzClaim ?? model("DealzClaim", claimSchema, "dealz_claims");
export const OwnerEdit = models.DealzOwnerEdit ?? model("DealzOwnerEdit", ownerEditSchema, "dealz_owner_edits");
export const MarketEvent = models.DealzEvent ?? model("DealzEvent", eventSchema, "dealz_events");
export const RateSnapshot = models.DealzRateSnapshot ?? model("DealzRateSnapshot", rateSnapshotSchema, "dealz_rate_snapshots");
export const AnalyticsEvent = models.DealzAnalytics ?? model("DealzAnalytics", analyticsSchema, "dealz_analytics");

export async function getSettings() {
  let doc = await Settings.findOne({ key: "site" });
  if (!doc) doc = await Settings.create({ key: "site" });
  return doc;
}

export function newId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}
