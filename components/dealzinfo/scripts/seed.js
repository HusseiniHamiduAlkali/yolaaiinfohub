import "dotenv/config";

import { connectDb, disconnectDb } from "../server/db.js";
import {
  Announcement,
  Business,
  Category,
  Commodity,
  Market,
  Settings,
  Submission,
  Review,
  MarketEvent,
  getSettings,
} from "../server/models.js";
import {
  ANNOUNCEMENTS,
  BUSINESSES,
  CATALOG_CATEGORIES,
  COMMODITIES,
  FEATURED,
  MARKETS,
  SUBMISSIONS,
  BUSINESS_HOURS,
  SEED_MARKET_DAYS,
  REVIEWS,
  EVENTS,
  DEFAULT_FARE_PER_KM,
} from "../server/seed-data.js";

const fresh = process.argv.includes("--fresh");

async function upsertAll(Model, rows) {
  if (!rows.length) return 0;
  await Model.bulkWrite(
    rows.map((row) => ({
      updateOne: { filter: { id: row.id }, update: { $set: row }, upsert: true },
    })),
    { ordered: false },
  );
  return rows.length;
}

async function run() {
  await connectDb();
  console.log("Connected to MongoDB");

  if (fresh) {
    console.log("--fresh: clearing business, submission, announcement, settings, review and event collections; catalog and price history are preserved");
    await Promise.all([
      Business.deleteMany({}),
      Submission.deleteMany({}),
      Announcement.deleteMany({}),
      Settings.deleteMany({}),
      Review.deleteMany({}),
      MarketEvent.deleteMany({}),
    ]);
  }

  console.log(`Markets: ${await upsertAll(Market, MARKETS)}`);
  console.log(`Categories: ${await upsertAll(Category, CATALOG_CATEGORIES.map(({ id, name, icon }, sortOrder) => ({ id, name, icon, sortOrder, active: true })))}`);
  console.log(`Commodities: ${await upsertAll(Commodity, COMMODITIES)}`);
  console.log("Price history preserved; seed does not generate sample prices or market availability.");

  console.log(`Businesses: ${await upsertAll(Business, BUSINESSES.map((b) => ({ ...b, hours: BUSINESS_HOURS[b.id] ?? null })))}`);
  console.log(`Reviews: ${await upsertAll(Review, REVIEWS)}`);
  console.log(`Events: ${await upsertAll(MarketEvent, EVENTS)}`);
  console.log(`Submissions: ${await upsertAll(Submission, SUBMISSIONS)}`);
  console.log(`Announcements: ${await upsertAll(Announcement, ANNOUNCEMENTS)}`);

  await Settings.findOneAndUpdate(
    { key: "site" },
    { key: "site", featuredMarkets: FEATURED.markets, featuredBusinesses: FEATURED.businesses },
    { upsert: true, setDefaultsOnInsert: true },
  );
  console.log("Featured markets and businesses set");

  const settings = await getSettings();
  if (!settings.marketDays || !Object.keys(settings.marketDays).length) settings.marketDays = SEED_MARKET_DAYS;
  if (!settings.farePerKm || !Object.keys(settings.farePerKm).length) settings.farePerKm = DEFAULT_FARE_PER_KM;
  settings.markModified("marketDays");
  settings.markModified("farePerKm");
  await settings.save();
  console.log("Market days and transport fares set (street rates stay blank until the admin enters them)");

  await disconnectDb();
  console.log("Seed complete.");
}

run().catch(async (error) => {
  console.error("Seed failed:", error.message);
  await disconnectDb().catch(() => {});
  process.exit(1);
});
