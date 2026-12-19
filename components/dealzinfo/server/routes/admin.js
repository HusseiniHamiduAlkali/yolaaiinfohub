import { Router } from "express";
import { z } from "zod";

import { buildQuotes, overviewStats } from "../../public/js/shared/analytics.js";
import {
  Announcement,
  Business,
  Category,
  Commodity,
  Market,
  MarketCommodity,
  Price,
  Submission,
  getSettings,
  newId,
} from "../models.js";
import { loadState } from "../state.js";

const router = Router();
const requireFullAdmin = (req, res, next) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ error: "Only a full administrator can do this" });
  }
  return next();
};

const bad = (res, error) => res.status(400).json({ error });
const normalizedName = (value) => String(value || "").trim().toLocaleLowerCase("en").replace(/\s+/g, " ");

/* -------------------------------- dashboard ------------------------------- */

router.get("/overview", async (_req, res, next) => {
  try {
    const state = await loadState({ includeUnapproved: true });
    const quotes = buildQuotes(state);
    res.json({
      stats: overviewStats(state, quotes),
      pending: state.submissions.filter((s) => s.status === "pending").length,
      unapprovedBusinesses: state.businesses.filter((b) => !b.approved).length,
    });
  } catch (error) {
    next(error);
  }
});

router.get("/catalog", async (_req, res, next) => {
  try {
    const [categories, markets, commodities, marketCommodities, prices, currentPrices] = await Promise.all([
      Category.find().sort({ sortOrder: 1, name: 1 }).lean(),
      Market.find().sort({ name: 1 }).lean(),
      Commodity.find().sort({ name: 1 }).lean(),
      MarketCommodity.find().sort({ updatedAt: -1 }).lean(),
      Price.find({ demo: { $ne: true } }).sort({ date: -1 }).limit(200).lean(),
      Price.aggregate([
        { $match: { demo: { $ne: true }, status: "VERIFIED" } },
        { $sort: { date: -1 } },
        { $group: { _id: { commodityId: "$commodityId", marketId: "$marketId" }, latest: { $first: "$$ROOT" } } },
        { $replaceRoot: { newRoot: "$latest" } },
      ]),
    ]);
    const strip = (rows) => rows.map(({ _id, ...row }) => row);
    return res.json({
      categories: strip(categories),
      markets: strip(markets),
      commodities: strip(commodities),
      marketCommodities: strip(marketCommodities),
      prices: strip(prices),
      currentPrices: strip(currentPrices),
    });
  } catch (error) {
    return next(error);
  }
});

/* ------------------------------- submissions ------------------------------ */

router.get("/submissions", async (_req, res, next) => {
  try {
    res.json(await Submission.find().sort({ createdAt: -1 }));
  } catch (error) {
    next(error);
  }
});

const moderateSchema = z.object({
  status: z.enum(["pending", "approved", "rejected", "clarification"]),
  moderatorNote: z.string().trim().max(600).optional(),
});

router.patch("/submissions/:id", async (req, res, next) => {
  try {
    const parsed = moderateSchema.safeParse(req.body);
    if (!parsed.success) return bad(res, "Invalid moderation request");
    const submission = await Submission.findOne({ id: req.params.id });
    if (!submission) return res.status(404).json({ error: "Submission not found" });

    submission.status = parsed.data.status;
    if (parsed.data.moderatorNote !== undefined) submission.moderatorNote = parsed.data.moderatorNote;

    // Approving publishes the submitted content.
    if (parsed.data.status === "approved" && submission.kind === "price") {
      const p = submission.payload ?? {};
      if (p.commodityId && p.marketId && Number(p.price) > 0) {
        const [commodity, market, association] = await Promise.all([
          Commodity.findOne({ id: String(p.commodityId), active: { $ne: false } }),
          Market.findOne({ id: String(p.marketId), active: { $ne: false } }),
          MarketCommodity.findOne({ marketId: String(p.marketId), commodityId: String(p.commodityId) }),
        ]);
        if (!commodity || !market) return bad(res, "The submitted market or commodity is no longer active");
        const units = association?.units?.length ? association.units : commodity.units || [];
        if (!units.includes(String(p.unit || "kg"))) return bad(res, "The submitted measurement unit is not configured for this market");
        const now = new Date().toISOString();
        await Price.create({
          id: newId("pr"),
          commodityId: String(p.commodityId),
          marketId: String(p.marketId),
          unit: p.unit ? String(p.unit) : "kg",
          variety: p.variety ? String(p.variety) : "",
          priceType: p.priceType === "wholesale" ? "wholesale" : "retail",
          livestock: p.livestock || null,
          price: Number(p.price),
          date: now,
          source: "Community submission (approved)",
          submittedBy: submission.submittedBy,
          status: "VERIFIED",
          lastVerifiedAt: now,
        });
        await MarketCommodity.findOneAndUpdate(
          { marketId: String(p.marketId), commodityId: String(p.commodityId) },
          {
            $set: { availability: "available", updatedAt: now },
            $addToSet: { units: String(p.unit || "kg") },
            $setOnInsert: { id: newId("mca") },
          },
          { upsert: true, setDefaultsOnInsert: true },
        );
      }
    }
    if (parsed.data.status === "approved" && submission.kind === "business") {
      const p = submission.payload ?? {};
      if (p.name) {
        await Business.create({
          id: newId("biz"),
          name: String(p.name),
          category: p.category ? String(p.category) : "Other",
          description: p.description ? String(p.description) : "Community submitted business.",
          area: p.area ? String(p.area) : "Yola",
          address: p.address ? String(p.address) : "",
          lat: Number(p.lat) || 9.2035,
          lng: Number(p.lng) || 12.4954,
          phone: p.phone ? String(p.phone) : undefined,
          whatsapp: p.whatsapp ? String(p.whatsapp) : undefined,
          openingHours: p.openingHours ? String(p.openingHours) : "Not provided",
          products: p.products ? String(p.products).split(",").map((x) => x.trim()).filter(Boolean) : [],
          verified: false,
          approved: true,
          createdAt: new Date().toISOString(),
        });
      }
    }

    await submission.save();
    return res.json(submission.toJSON());
  } catch (error) {
    return next(error);
  }
});

/* --------------------------------- prices --------------------------------- */

const livestockSchema = z.object({
  animalType: z.string().trim().max(80).optional(),
  breed: z.string().trim().max(100).optional(),
  sex: z.enum(["male", "female", "unknown"]).optional(),
  ageGroup: z.enum(["calf", "young", "adult", "old"]).optional(),
  weightKg: z.coerce.number().positive().max(100_000).optional(),
  condition: z.string().trim().max(300).optional(),
  animalsAvailable: z.coerce.number().int().min(0).max(1_000_000).optional(),
});

const priceSchema = z.object({
  commodityId: z.string().trim().min(1),
  marketId: z.string().trim().min(1),
  unit: z.string().trim().min(1).max(40),
  variety: z.string().trim().max(80).optional(),
  priceType: z.enum(["retail", "wholesale"]).default("retail"),
  price: z.coerce.number().positive().max(100_000_000),
  minPrice: z.coerce.number().positive().max(100_000_000).optional(),
  maxPrice: z.coerce.number().positive().max(100_000_000).optional(),
  date: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).optional(),
  source: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(600).optional(),
  livestock: livestockSchema.optional(),
  status: z.enum(["VERIFIED", "PENDING", "OUTDATED", "COMMUNITY SUBMITTED"]).optional(),
});

router.post("/prices", async (req, res, next) => {
  try {
    const parsed = priceSchema.safeParse(req.body);
    if (!parsed.success) return bad(res, parsed.error.issues[0]?.message ?? "Invalid price");
    const d = parsed.data;
    const [commodity, market] = await Promise.all([
      Commodity.findOne({ id: d.commodityId, active: { $ne: false } }),
      Market.findOne({ id: d.marketId, active: { $ne: false } }),
    ]);
    if (!commodity || !market) return bad(res, "Unknown commodity or market");
    const association = await MarketCommodity.findOne({ marketId: d.marketId, commodityId: d.commodityId });
    const validUnits = [...new Set([
      ...(association?.units?.length ? association.units : commodity.units || []),
      ...(commodity.defaultUnit ? [commodity.defaultUnit] : []),
    ])];
    if (!validUnits.includes(d.unit)) return bad(res, "Choose a measurement unit configured for this commodity");
    const parsedDate = d.date ? new Date(d.date) : new Date();
    if (!Number.isFinite(parsedDate.getTime())) return bad(res, "Enter a valid recording date");
    if (parsedDate.getTime() > Date.now()) return bad(res, "A price update cannot be dated in the future");
    const date = parsedDate.toISOString();
    const created = await Price.create({
      id: newId("pr"),
      ...d,
      date,
      source: d.source || "Admin entry",
      submittedBy: req.user.name,
      status: d.status ?? "VERIFIED",
      lastVerifiedAt: date,
    });
    await MarketCommodity.findOneAndUpdate(
      { marketId: d.marketId, commodityId: d.commodityId },
      {
        $set: { availability: "available", updatedAt: new Date().toISOString() },
        $addToSet: { units: d.unit },
        $setOnInsert: { id: newId("mca") },
      },
      { upsert: true, setDefaultsOnInsert: true },
    );
    return res.status(201).json(created.toJSON());
  } catch (error) {
    return next(error);
  }
});

router.delete("/prices/:id", async (req, res, next) => {
  return res.status(409).json({ error: "Price history is retained. Record a newer price or mark the existing record outdated instead." });
});

/* --------------------------------- markets -------------------------------- */

const marketSchema = z.object({
  id: z.string().trim().min(2).max(60).optional(),
  name: z.string().trim().min(2).max(160),
  area: z.string().trim().max(120).optional(),
  address: z.string().trim().max(200).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  openingHours: z.string().trim().max(120).optional(),
  description: z.string().trim().max(600).optional(),
  phone: z.string().trim().max(40).optional(),
  categories: z.array(z.string().trim().max(60)).optional(),
  marketType: z.string().trim().max(80).optional(),
  specializations: z.array(z.string().trim().max(100)).max(30).optional(),
  active: z.boolean().optional(),
  catalogueManaged: z.boolean().optional(),
});

router.post("/markets", async (req, res, next) => {
  try {
    const parsed = marketSchema.safeParse(req.body);
    if (!parsed.success) return bad(res, parsed.error.issues[0]?.message ?? "Invalid market");
    const d = parsed.data;
    if ((d.lat === undefined) !== (d.lng === undefined)) return bad(res, "Provide both map coordinates or leave both blank");
    if (!d.id) {
      const existing = await Market.find().select("id name").lean();
      const duplicate = existing.find((market) => normalizedName(market.name) === normalizedName(d.name));
      if (duplicate) return res.status(409).json({ error: `A market with this name already exists (${duplicate.id})` });
    }
    const id = d.id || newId("mkt");
    const updated = await Market.findOneAndUpdate(
      { id },
      { ...d, id, updatedAt: new Date().toISOString() },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
    return res.json(updated.toJSON());
  } catch (error) {
    return next(error);
  }
});

router.patch("/markets/:id", async (req, res, next) => {
  try {
    const parsed = marketSchema.partial().omit({ id: true }).safeParse(req.body);
    if (!parsed.success) return bad(res, parsed.error.issues[0]?.message ?? "Invalid market update");
    if ((parsed.data.lat === undefined) !== (parsed.data.lng === undefined) && ("lat" in parsed.data || "lng" in parsed.data)) {
      return bad(res, "Provide both map coordinates or leave both blank");
    }
    const market = await Market.findOneAndUpdate(
      { id: req.params.id },
      { ...parsed.data, updatedAt: new Date().toISOString() },
      { new: true, runValidators: true },
    );
    if (!market) return res.status(404).json({ error: "Market not found" });
    return res.json(market.toJSON());
  } catch (error) {
    return next(error);
  }
});

router.delete("/markets/:id", requireFullAdmin, async (req, res, next) => {
  try {
    const market = await Market.findOne({ id: req.params.id });
    if (!market) return res.status(404).json({ error: "Market not found" });
    const references = await Price.countDocuments({ marketId: req.params.id });
    if (references) return res.status(409).json({ error: "This market has price history. Deactivate it instead to preserve its records." });
    await MarketCommodity.deleteMany({ marketId: req.params.id });
    await market.deleteOne();
    return res.json({ ok: true });
  } catch (error) {
    return next(error);
  }
});

/* ------------------------------- commodities ------------------------------ */

const commoditySchema = z.object({
  id: z.string().trim().min(2).max(60).optional(),
  name: z.string().trim().min(2).max(160),
  englishName: z.string().trim().max(160).optional(),
  localName: z.string().trim().max(120).optional(),
  category: z.string().trim().max(60).optional(),
  categoryId: z.string().trim().max(60).optional(),
  categoryIds: z.array(z.string().trim().max(60)).max(15).optional(),
  subcategory: z.string().trim().max(100).optional(),
  description: z.string().trim().max(600).optional(),
  units: z.array(z.string().trim().min(1).max(40)).min(1).max(30),
  defaultUnit: z.string().trim().min(1).max(40).optional(),
  variants: z.array(z.string().trim().max(60)).optional(),
  aliases: z.array(z.string().trim().max(100)).optional(),
  image: z.string().trim().max(300).optional(),
  icon: z.string().trim().max(40).optional(),
  active: z.boolean().optional(),
});

router.post("/commodities", async (req, res, next) => {
  try {
    const parsed = commoditySchema.safeParse(req.body);
    if (!parsed.success) return bad(res, parsed.error.issues[0]?.message ?? "Invalid commodity");
    const d = parsed.data;
    const categoryIds = [...new Set([...(d.categoryIds || []), ...(d.categoryId ? [d.categoryId] : [])])];
    if (categoryIds.length) {
      const categoryCount = await Category.countDocuments({ id: { $in: categoryIds }, active: true });
      if (categoryCount !== categoryIds.length) return bad(res, "Choose active catalogue categories");
    }
    const defaultUnit = d.defaultUnit || d.units[0];
    if (!d.units.includes(defaultUnit)) return bad(res, "The default unit must be included in the unit list");
    if (!d.id) {
      const existing = await Commodity.find().select("id name englishName").lean();
      const nameKey = normalizedName(d.englishName || d.name);
      const duplicate = existing.find((commodity) =>
        normalizedName(commodity.englishName || commodity.name) === nameKey ||
        normalizedName(commodity.name) === normalizedName(d.name));
      if (duplicate) return res.status(409).json({ error: `A commodity with this name already exists (${duplicate.id})` });
    }
    const id = d.id || newId("cmd");
    const updated = await Commodity.findOneAndUpdate(
      { id },
      {
        ...d,
        id,
        englishName: d.englishName || d.name,
        categoryIds,
        defaultUnit,
        updatedAt: new Date().toISOString(),
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
    return res.json(updated.toJSON());
  } catch (error) {
    return next(error);
  }
});

router.patch("/commodities/:id", async (req, res, next) => {
  try {
    const parsed = z.object({ active: z.boolean() }).safeParse(req.body);
    if (!parsed.success) return bad(res, "Invalid commodity update");
    const commodity = await Commodity.findOneAndUpdate(
      { id: req.params.id },
      { ...parsed.data, updatedAt: new Date().toISOString() },
      { new: true },
    );
    if (!commodity) return res.status(404).json({ error: "Commodity not found" });
    return res.json(commodity.toJSON());
  } catch (error) {
    return next(error);
  }
});

router.delete("/commodities/:id", requireFullAdmin, async (req, res, next) => {
  try {
    const commodity = await Commodity.findOne({ id: req.params.id });
    if (!commodity) return res.status(404).json({ error: "Commodity not found" });
    const references = await Promise.all([
      Price.countDocuments({ commodityId: req.params.id }),
      MarketCommodity.countDocuments({ commodityId: req.params.id }),
    ]);
    if (references.some(Boolean)) return res.status(409).json({ error: "This commodity is referenced by availability or price history. Deactivate it instead to preserve its records." });
    await commodity.deleteOne();
    return res.json({ ok: true });
  } catch (error) {
    return next(error);
  }
});

/* ------------------------- market/commodity availability ---------------- */

const marketCommoditySchema = z.object({
  marketId: z.string().trim().min(1).max(60),
  commodityId: z.string().trim().min(1).max(60),
  availability: z.enum(["available", "not_sold", "temporarily_unavailable", "seasonal", "unknown"]),
  units: z.array(z.string().trim().min(1).max(40)).max(30).optional(),
  notes: z.string().trim().max(600).optional(),
});

router.post("/market-commodities", async (req, res, next) => {
  try {
    const parsed = marketCommoditySchema.safeParse(req.body);
    if (!parsed.success) return bad(res, parsed.error.issues[0]?.message ?? "Invalid market availability");
    const data = parsed.data;
    const [market, commodity] = await Promise.all([
      Market.findOne({ id: data.marketId }),
      Commodity.findOne({ id: data.commodityId }),
    ]);
    if (!market || !commodity) return bad(res, "Choose an existing market and commodity");
    const id = `mca-${data.marketId}-${data.commodityId}`.slice(0, 120);
    const units = [...new Set(data.units || [])];
    if (data.availability === "available" && !units.length) {
      units.push(commodity.defaultUnit || commodity.units?.[0] || "kg");
    }
    const updated = await MarketCommodity.findOneAndUpdate(
      { marketId: data.marketId, commodityId: data.commodityId },
      {
        ...data,
        units,
        id,
        updatedAt: new Date().toISOString(),
      },
      { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true },
    );
    return res.json(updated.toJSON());
  } catch (error) {
    return next(error);
  }
});

router.delete("/market-commodities/:id", async (req, res, next) => {
  try {
    const association = await MarketCommodity.findOneAndUpdate(
      { id: req.params.id },
      { availability: "not_sold", updatedAt: new Date().toISOString() },
      { new: true },
    );
    if (!association) return res.status(404).json({ error: "Market availability record not found" });
    return res.json(association.toJSON());
  } catch (error) {
    return next(error);
  }
});

/* ------------------------------- businesses ------------------------------- */

router.get("/businesses", async (_req, res, next) => {
  try {
    res.json(await Business.find().sort({ createdAt: -1 }));
  } catch (error) {
    next(error);
  }
});

const businessFlagsSchema = z.object({
  approved: z.boolean().optional(),
  verified: z.boolean().optional(),
});

router.patch("/businesses/:id", async (req, res, next) => {
  try {
    const parsed = businessFlagsSchema.safeParse(req.body);
    if (!parsed.success) return bad(res, "Invalid business update");
    const business = await Business.findOneAndUpdate({ id: req.params.id }, parsed.data, { new: true });
    if (!business) return res.status(404).json({ error: "Business not found" });
    return res.json(business.toJSON());
  } catch (error) {
    return next(error);
  }
});

router.delete("/businesses/:id", requireFullAdmin, async (req, res, next) => {
  try {
    const result = await Business.deleteOne({ id: req.params.id });
    if (!result.deletedCount) return res.status(404).json({ error: "Business not found" });
    const settings = await getSettings();
    settings.featuredBusinesses = settings.featuredBusinesses.filter((b) => b !== req.params.id);
    await settings.save();
    return res.json({ ok: true });
  } catch (error) {
    return next(error);
  }
});

/* --------------------------------- featured ------------------------------- */

router.get("/featured", async (_req, res, next) => {
  try {
    const settings = await getSettings();
    res.json({ markets: settings.featuredMarkets, businesses: settings.featuredBusinesses });
  } catch (error) {
    next(error);
  }
});

router.post("/featured/toggle", async (req, res, next) => {
  try {
    const parsed = z
      .object({ kind: z.enum(["market", "business"]), id: z.string().trim().min(1) })
      .safeParse(req.body);
    if (!parsed.success) return bad(res, "Invalid featured toggle");
    const settings = await getSettings();
    const key = parsed.data.kind === "market" ? "featuredMarkets" : "featuredBusinesses";
    const list = settings[key];
    const index = list.indexOf(parsed.data.id);
    if (index >= 0) list.splice(index, 1);
    else list.push(parsed.data.id);
    settings[key] = list;
    await settings.save();
    return res.json({ markets: settings.featuredMarkets, businesses: settings.featuredBusinesses });
  } catch (error) {
    return next(error);
  }
});

/* ------------------------------ announcements ----------------------------- */

const announcementSchema = z.object({
  id: z.string().trim().max(60).optional(),
  kind: z.enum(["announcement", "notice", "alert"]),
  title: z.string().trim().min(3).max(180),
  body: z.string().trim().max(1200).optional(),
  featured: z.boolean().optional(),
});

router.post("/announcements", async (req, res, next) => {
  try {
    const parsed = announcementSchema.safeParse(req.body);
    if (!parsed.success) return bad(res, parsed.error.issues[0]?.message ?? "Invalid announcement");
    const d = parsed.data;
    const id = d.id || newId("ann");
    const updated = await Announcement.findOneAndUpdate(
      { id },
      { ...d, id },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
    return res.json(updated.toJSON());
  } catch (error) {
    return next(error);
  }
});

router.delete("/announcements/:id", async (req, res, next) => {
  try {
    const result = await Announcement.deleteOne({ id: req.params.id });
    if (!result.deletedCount) return res.status(404).json({ error: "Announcement not found" });
    return res.json({ ok: true });
  } catch (error) {
    return next(error);
  }
});

export default router;
