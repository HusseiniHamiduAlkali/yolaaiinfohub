// Admin routes for the v4 features. Mounted behind the Hub's requireAdmin guard.
import { Router } from "express";
import crypto from "node:crypto";
import { z } from "zod";

import { AnalyticsEvent, Business, Claim, MarketEvent, OwnerEdit, Review, Submission, getSettings, newId } from "../models.js";

const router = Router();
const bad = (res, p) => res.status(400).json({ error: p.error.issues[0]?.message ?? "Invalid request" });
const status = z.object({ status: z.enum(["approved", "rejected"]) });

/* reviews */
router.get("/reviews", async (_req, res, next) => { try { res.json(await Review.find().sort({ createdAt: -1 }).limit(200)); } catch (e) { next(e); } });
router.patch("/reviews/:id", async (req, res, next) => {
  try {
    const p = status.safeParse(req.body); if (!p.success) return bad(res, p);
    const r = await Review.findOneAndUpdate({ id: req.params.id }, { status: p.data.status }, { new: true });
    return r ? res.json(r) : res.status(404).json({ error: "Not found" });
  } catch (e) { return next(e); }
});

/* claims — approving issues a one-time owner code */
router.get("/claims", async (_req, res, next) => { try { res.json(await Claim.find().sort({ createdAt: -1 }).limit(200)); } catch (e) { next(e); } });
router.patch("/claims/:id", async (req, res, next) => {
  try {
    const p = status.safeParse(req.body); if (!p.success) return bad(res, p);
    const claim = await Claim.findOne({ id: req.params.id });
    if (!claim) return res.status(404).json({ error: "Not found" });
    claim.status = p.data.status;
    let ownerCode;
    if (p.data.status === "approved") {
      ownerCode = crypto.randomBytes(4).toString("hex").toUpperCase();
      await Business.updateOne({ id: claim.businessId }, { ownerCode, ownerName: claim.name, ownerPhone: claim.phone });
    }
    await claim.save();
    return res.json({ ...claim.toJSON(), ownerCode });
  } catch (e) { return next(e); }
});

/* owner edits — nothing goes live until approved here */
router.get("/owner-edits", async (_req, res, next) => { try { res.json(await OwnerEdit.find().sort({ createdAt: -1 }).limit(200)); } catch (e) { next(e); } });
router.patch("/owner-edits/:id", async (req, res, next) => {
  try {
    const p = status.safeParse(req.body); if (!p.success) return bad(res, p);
    const ed = await OwnerEdit.findOne({ id: req.params.id });
    if (!ed) return res.status(404).json({ error: "Not found" });
    if (p.data.status === "approved" && ed.status === "pending") {
      const c = { ...ed.changes };
      if (typeof c.products === "string") c.products = c.products.split(",").map((s) => s.trim()).filter(Boolean);
      await Business.updateOne({ id: ed.businessId }, c);
    }
    ed.status = p.data.status;
    await ed.save();
    return res.json(ed);
  } catch (e) { return next(e); }
});

/* street rates, fares, market days */
router.get("/settings", async (_req, res, next) => { try { const s = await getSettings(); res.json({ streetRates: s.streetRates, farePerKm: s.farePerKm, marketDays: s.marketDays }); } catch (e) { next(e); } });
const hhmm = z.string().regex(/^\d{2}:\d{2}$/);
const settingsSchema = z.object({
  streetRates: z.array(z.object({ code: z.string().length(3), rate: z.coerce.number().positive().max(10_000_000) })).max(30).optional(),
  farePerKm: z.record(z.coerce.number().min(0).max(5000)).optional(),
  marketDays: z.record(z.object({ days: z.array(z.number().int().min(0).max(6)), open: hhmm, close: hhmm, busy: z.string().max(120).optional(), bigDay: z.number().int().min(0).max(6).nullable().optional() })).optional(),
});
router.put("/settings", async (req, res, next) => {
  try {
    const p = settingsSchema.safeParse(req.body); if (!p.success) return bad(res, p);
    const s = await getSettings();
    if (p.data.streetRates) s.streetRates = p.data.streetRates.map((r) => ({ ...r, code: r.code.toUpperCase(), updatedAt: new Date().toISOString() }));
    if (p.data.farePerKm) { s.farePerKm = p.data.farePerKm; s.markModified("farePerKm"); }
    if (p.data.marketDays) { s.marketDays = p.data.marketDays; s.markModified("marketDays"); }
    await s.save();
    return res.json({ ok: true });
  } catch (e) { return next(e); }
});

/* calendar events */
const eventSchema = z.object({ title: z.string().trim().min(2, "Add an event title").max(120), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"), marketId: z.string().max(60).optional(), note: z.string().max(300).optional() });
router.post("/events", async (req, res, next) => {
  try { const p = eventSchema.safeParse(req.body); if (!p.success) return bad(res, p); return res.status(201).json(await MarketEvent.create({ id: newId("evt"), ...p.data })); } catch (e) { return next(e); }
});
router.delete("/events/:id", async (req, res, next) => { try { await MarketEvent.deleteOne({ id: req.params.id }); res.json({ ok: true }); } catch (e) { next(e); } });

/* photo submissions */
router.get("/photo-submissions", async (_req, res, next) => { try { res.json(await Submission.find({ "photos.0": { $exists: true } }).sort({ createdAt: -1 }).limit(100)); } catch (e) { next(e); } });

/* analytics */
router.get("/analytics", async (_req, res, next) => {
  try {
    const since = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
    const [views, searches, pages, submissions, contributors, reviews, ownerEdits, claims] = await Promise.all([
      AnalyticsEvent.aggregate([{ $match: { type: "view", day: { $gte: since } } }, { $group: { _id: "$day", n: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
      AnalyticsEvent.aggregate([{ $match: { type: "search", day: { $gte: since }, value: { $exists: true, $ne: "" } } }, { $group: { _id: { $toLower: "$value" }, n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 10 }]),
      AnalyticsEvent.aggregate([{ $match: { type: "view", day: { $gte: since } } }, { $group: { _id: "$page", n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 10 }]),
      Submission.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
      Submission.aggregate([{ $group: { _id: "$submittedBy", n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 8 }]),
      Review.countDocuments({ status: "pending" }), OwnerEdit.countDocuments({ status: "pending" }), Claim.countDocuments({ status: "pending" }),
    ]);
    res.json({ views, searches, pages, submissions, contributors, pending: { reviews, ownerEdits, claims } });
  } catch (e) { next(e); }
});

export default router;
