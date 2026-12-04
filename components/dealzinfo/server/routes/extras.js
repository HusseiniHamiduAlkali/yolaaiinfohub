// Public routes for the v4 features: rates, reviews, claims, owner edits,
// calendar, analytics tracking and photo price reports.
import { Router, json } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { AnalyticsEvent, Business, Claim, Commodity, Market, MarketEvent, OwnerEdit, RateSnapshot, Review, Submission, getSettings, newId } from "../models.js";

const router = Router();
const here = path.dirname(fileURLToPath(import.meta.url));
export const UPLOAD_DIR = path.resolve(here, "../../uploads");

const limiter = (max) => rateLimit({ windowMs: 60 * 60 * 1000, max, standardHeaders: true, legacyHeaders: false, message: { error: "Too many requests from this device. Please try again later." } });
const text = (max) => z.string().trim().max(max);
const bad = (res, parsed) => res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid request" });

/* --------------------------------- rates --------------------------------- */
let cache = { at: 0, data: null };
const HOUR = 60 * 60 * 1000;

async function fetchOfficial(force) {
  if (!force && cache.data && Date.now() - cache.at < HOUR) return cache.data;
  const r = await fetch("https://open.er-api.com/v6/latest/NGN");
  if (!r.ok) throw new Error("Rate source unavailable");
  const body = await r.json();
  if (body.result !== "success") throw new Error("Rate source error");
  cache = { at: Date.now(), data: { rates: body.rates, updatedAt: new Date((body.time_last_update_unix || Date.now() / 1000) * 1000).toISOString(), source: "open.er-api.com" } };
  const day = new Date().toISOString().slice(0, 10);
  await RateSnapshot.updateOne({ date: day }, { $set: { date: day, rates: body.rates } }, { upsert: true }).catch(() => {});
  return cache.data;
}

router.get("/rates", limiter(600), async (req, res, next) => {
  try {
    const settings = await getSettings();
    const street = Object.fromEntries((settings.streetRates || []).map((s) => [s.code, { rate: s.rate, updatedAt: s.updatedAt }]));
    try {
      const force = req.query.refresh === "1" && Date.now() - cache.at > 60_000;
      return res.json({ ...(await fetchOfficial(force)), street });
    } catch {
      if (cache.data) return res.json({ ...cache.data, street, stale: true });
      const last = await RateSnapshot.findOne().sort({ date: -1 }).lean();
      if (last) return res.json({ rates: last.rates, updatedAt: `${last.date}T00:00:00.000Z`, source: "saved", street });
      return res.status(503).json({ error: "Rates unavailable right now" });
    }
  } catch (e) { return next(e); }
});

router.get("/rates/history", async (_req, res, next) => {
  try {
    const rows = await RateSnapshot.find().sort({ date: -1 }).limit(30).lean();
    const history = {};
    for (const row of rows.reverse()) for (const [code, v] of Object.entries(row.rates || {})) (history[code] ??= []).push(v);
    res.json({ history, days: rows.map((r) => r.date) });
  } catch (e) { next(e); }
});

router.get("/settings/public", async (_req, res, next) => {
  try { const s = await getSettings(); res.json({ farePerKm: s.farePerKm || {} }); } catch (e) { next(e); }
});

/* -------------------------------- calendar ------------------------------- */
router.get("/calendar", async (_req, res, next) => {
  try {
    const s = await getSettings();
    const events = await MarketEvent.find().sort({ date: 1 }).lean();
    res.json({ days: s.marketDays || {}, events: events.map(({ _id, ...e }) => e) });
  } catch (e) { next(e); }
});

/* -------------------------------- reviews -------------------------------- */
router.get("/reviews/summary", async (_req, res, next) => {
  try {
    const rows = await Review.aggregate([{ $match: { status: "approved" } }, { $group: { _id: "$businessId", avg: { $avg: "$rating" }, count: { $sum: 1 } } }]);
    res.json({ summary: Object.fromEntries(rows.map((r) => [r._id, { avg: r.avg, count: r.count }])) });
  } catch (e) { next(e); }
});

router.get("/reviews", async (req, res, next) => {
  try {
    const items = await Review.find({ businessId: String(req.query.businessId || ""), status: "approved" }).sort({ createdAt: -1 }).limit(50);
    const count = items.length;
    const avg = count ? items.reduce((a, r) => a + r.rating, 0) / count : 0;
    res.json({ items, count, avg });
  } catch (e) { next(e); }
});

const reviewSchema = z.object({ businessId: text(60).min(1), name: text(80).min(2, "Add your name"), rating: z.coerce.number().int().min(1).max(5), comment: text(600).min(3, "Tell us a little about your experience") });
router.post("/reviews", limiter(10), async (req, res, next) => {
  try {
    const p = reviewSchema.safeParse(req.body);
    if (!p.success) return bad(res, p);
    if (!(await Business.exists({ id: p.data.businessId, approved: true }))) return res.status(404).json({ error: "Business not found" });
    const r = await Review.create({ id: newId("rev"), ...p.data, status: "pending" });
    return res.status(201).json({ ok: true, reference: r.id });
  } catch (e) { return next(e); }
});

/* ------------------------- claims and owner edits ------------------------ */
const claimSchema = z.object({ businessId: text(60).min(1), name: text(120).min(2, "Add your name"), phone: text(40).min(7, "Add a phone number"), proof: text(600).optional() });
router.post("/claims", limiter(5), async (req, res, next) => {
  try {
    const p = claimSchema.safeParse(req.body);
    if (!p.success) return bad(res, p);
    if (!(await Business.exists({ id: p.data.businessId }))) return res.status(404).json({ error: "Business not found" });
    const c = await Claim.create({ id: newId("clm"), ...p.data, status: "pending" });
    return res.status(201).json({ ok: true, reference: c.id });
  } catch (e) { return next(e); }
});

const editSchema = z.object({
  businessId: text(60).min(1), code: text(40).min(4),
  changes: z.object({ phone: text(40), whatsapp: text(40), openingHours: text(120), products: text(400), description: text(600) }).partial().strict(),
});
router.post("/owner/edits", limiter(20), async (req, res, next) => {
  try {
    const p = editSchema.safeParse(req.body);
    if (!p.success) return bad(res, p);
    const biz = await Business.findOne({ id: p.data.businessId }).lean();
    if (!biz?.ownerCode || biz.ownerCode !== p.data.code.toUpperCase()) return res.status(403).json({ error: "That owner code doesn't match this business" });
    const ed = await OwnerEdit.create({ id: newId("edt"), businessId: biz.id, changes: p.data.changes, status: "pending" });
    return res.status(201).json({ ok: true, reference: ed.id });
  } catch (e) { return next(e); }
});

/* ---------------------------- photo price report ------------------------- */
const photoSchema = z.object({
  submittedBy: text(120).min(2, "Tell us who is reporting"), contact: text(120).optional(), note: text(600).optional(),
  payload: z.object({ commodityId: text(60).min(1), marketId: text(60).min(1), unit: text(40).min(1), price: z.coerce.number().positive().max(100_000_000) }),
  photos: z.array(z.string().max(1_500_000)).max(2).default([]),
});
router.post("/submissions/photo", limiter(20), json({ limit: "4mb" }), async (req, res, next) => {
  try {
    const p = photoSchema.safeParse(req.body);
    if (!p.success) return bad(res, p);
    const [c, m] = await Promise.all([Commodity.exists({ id: p.data.payload.commodityId }), Market.exists({ id: p.data.payload.marketId })]);
    if (!c || !m) return res.status(400).json({ error: "Choose an item and market from the lists" });
    const id = newId("sub");
    const files = [];
    for (const [i, d] of p.data.photos.entries()) {
      const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(d);
      if (!match) return res.status(400).json({ error: "Photos must be JPEG, PNG or WebP images" });
      files.push({ name: `${id}-${i}.${match[1] === "jpeg" ? "jpg" : match[1]}`, data: Buffer.from(match[2], "base64") });
    }
    if (files.length) await fs.mkdir(UPLOAD_DIR, { recursive: true });
    for (const f of files) await fs.writeFile(path.join(UPLOAD_DIR, f.name), f.data);
    await Submission.create({
      id, kind: "price", status: "pending", submittedBy: p.data.submittedBy, contact: p.data.contact, note: p.data.note,
      payload: p.data.payload, photos: files.map((f) => `/api/dealz/uploads/${f.name}`), createdAt: new Date().toISOString(),
    });
    return res.status(201).json({ ok: true, reference: id });
  } catch (e) { return next(e); }
});

/* -------------------------------- analytics ------------------------------ */
const trackSchema = z.object({ type: z.enum(["view", "search", "watch"]), page: text(40), value: text(80).optional() });
router.post("/track", limiter(1200), json({ type: ["application/json", "text/plain"], limit: "2kb" }), async (req, res) => {
  const p = trackSchema.safeParse(req.body);
  if (p.success) await AnalyticsEvent.create({ ...p.data, day: new Date().toISOString().slice(0, 10) }).catch(() => {});
  res.status(204).end();
});

export default router;
