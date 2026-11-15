import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "..", "data");

export const CONTENT_FILES = {
  centres: "recycling-centres.json",
  "waste-categories": "waste-categories.json",
  schedule: "schedule.json",
  tips: "tips.json",
};

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function hasStrings(value) {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function hasUniqueIds(items) {
  if (!Array.isArray(items) || items.length === 0) return false;
  const ids = items.map((item) => item?.id);
  return ids.every((id) =>
    Number.isInteger(id) ||
    (typeof id === "string" && /^[A-Za-z0-9_-]+$/.test(id))
  ) &&
    new Set(ids.map(String)).size === ids.length;
}

function validateContent(collection, data) {
  if (collection === "centres") {
    if (!Array.isArray(data) || data.length === 0 || !hasUniqueIds(data)) {
      return "Centres must be a non-empty array with unique IDs.";
    }
    if (data.some((item) =>
      !isRecord(item) ||
      ["name", "type", "address"].some((key) => typeof item[key] !== "string" || !item[key].trim()) ||
      !hasStrings(item.materials) ||
      ![null, undefined].includes(item.lat) && (typeof item.lat !== "number" || !Number.isFinite(item.lat) || item.lat < -90 || item.lat > 90) ||
      ![null, undefined].includes(item.lon) && (typeof item.lon !== "number" || !Number.isFinite(item.lon) || item.lon < -180 || item.lon > 180) ||
      ![null, undefined].includes(item.pays) && typeof item.pays !== "boolean"
    )) {
      return "Each centre needs a name, type, address, materials list, and valid optional coordinates/payment value.";
    }
    return null;
  }

  if (collection === "waste-categories") {
    if (!isRecord(data) || !hasUniqueIds(data.categories)) {
      return "Waste categories must contain a non-empty categories list with unique IDs.";
    }
    if (data.categories.some((item) =>
      !isRecord(item) ||
      ["label", "material"].some((key) => typeof item[key] !== "string" || !item[key].trim()) ||
      !hasStrings(item.keywords)
    )) {
      return "Each waste category needs a label, material, and keywords list.";
    }
    return null;
  }

  if (collection === "schedule") {
    if (!isRecord(data) || typeof data.provider !== "string" || typeof data.note !== "string" || !hasUniqueIds(data.zones)) {
      return "The schedule needs provider and note text plus a non-empty zones list with unique IDs.";
    }
    if (data.zones.some((zone) =>
      !isRecord(zone) ||
      ["name", "lga", "window", "crew"].some((key) => typeof zone[key] !== "string" || !zone[key].trim()) ||
      ["general", "recyclables", "organic"].some((key) =>
        !hasStrings(zone[key]) || zone[key].some((day) =>
          !["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].includes(day)
        )
      )
    )) {
      return "Each schedule zone needs a name, LGA, collection window, crew, and collection-day lists.";
    }
    return null;
  }

  if (collection === "tips") {
    if (!isRecord(data) || !hasUniqueIds(data.tips) || !isRecord(data.carbonFactors)) {
      return "The eco library needs a non-empty tips list with unique IDs and carbon factors.";
    }
    if (data.tips.some((tip) =>
      !isRecord(tip) ||
      ["category", "title", "body", "impact"].some((key) => typeof tip[key] !== "string" || !tip[key].trim())
    )) {
      return "Each eco tip needs category, title, body, and impact text.";
    }
    if (Object.values(data.carbonFactors).some((factor) => typeof factor !== "number" || !Number.isFinite(factor) || factor < 0)) {
      return "Carbon factors must all be finite, non-negative numbers.";
    }
    return null;
  }

  return "Unknown EcoInfo content collection.";
}

export function initializeContentStore(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS eco_content (
      collection TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    )
  `);

  const insertIfMissing = db.prepare(
    "INSERT OR IGNORE INTO eco_content (collection, payload, updatedAt) VALUES (?, ?, ?)",
  );
  const now = new Date().toISOString();
  for (const [collection, filename] of Object.entries(CONTENT_FILES)) {
    const data = JSON.parse(readFileSync(path.join(DATA_DIR, filename), "utf8"));
    const validationError = validateContent(collection, data);
    if (validationError) throw new Error(`${filename}: ${validationError}`);
    insertIfMissing.run(collection, JSON.stringify(data), now);
  }
}

export function getContent(db, collection) {
  const row = db.prepare("SELECT payload, updatedAt FROM eco_content WHERE collection = ?").get(collection);
  return row ? { data: JSON.parse(row.payload), updatedAt: row.updatedAt } : null;
}

export function listContent(db) {
  return db.prepare("SELECT collection, updatedAt FROM eco_content ORDER BY collection").all();
}

export function saveContent(db, collection, data) {
  const validationError = validateContent(collection, data);
  if (validationError) return validationError;
  db.prepare(`
    INSERT INTO eco_content (collection, payload, updatedAt) VALUES (?, ?, ?)
    ON CONFLICT(collection) DO UPDATE SET payload = excluded.payload, updatedAt = excluded.updatedAt
  `).run(collection, JSON.stringify(data), new Date().toISOString());
  return null;
}

export function isContentCollection(collection) {
  return Object.hasOwn(CONTENT_FILES, collection);
}
