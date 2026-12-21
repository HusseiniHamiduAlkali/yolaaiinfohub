// Loads live data from the DealzInfo server and keeps the last good copy in the
// browser so pages still work offline. Falls back to sample figures otherwise.
import { api } from "../api.js";
import { CATEGORIES, MARKET_DAYS, categoryOf } from "./catalog.js";
import { DEALZ_MARKETS } from "./markets.js";
// This module lives in public/js/features.  The shared catalogue is owned by
// the DealzInfo module root, not the public directory.
import { CATALOG_COMMODITIES } from "../../../catalog-data.js";

const CACHE_KEY = "dealzinfo.cache.bootstrap.v1";

export function apiBase() {
  return window.getApiBase?.() || window.API_BASE || window.location.origin;
}

export async function request(path, options = {}) {
  const res = await fetch(`${apiBase()}/api/dealz${path}`, {
    credentials: "include",
    headers: options.body ? { "Content-Type": "application/json" } : {},
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

function readCache() {
  try { return JSON.parse(localStorage.getItem(CACHE_KEY) || "null"); } catch { return null; }
}
function writeCache(data) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: new Date().toISOString(), data })); } catch { /* storage full */ }
}

let pending = null;
const REMOVED_MARKET_IDS = new Set([
  "mkt-yola-main",
  "mkt-jimeta",
  "mkt-kasuwan-tike",
  "mkt-mubi-road",
  "mkt-ngurore",
  "mkt-numan",
]);
/** Returns { data, source: "live" | "saved" | "sample", savedAt } */
export function loadData() {
  if (pending) return pending;
  pending = api.bootstrap()
    .then((data) => { const clean = enrich(data); writeCache(clean); return { data: clean, source: "live", savedAt: new Date().toISOString() }; })
    .catch(() => {
      const cached = readCache();
      if (cached?.data) return { data: enrich(cached.data), source: "saved", savedAt: cached.savedAt };
      return { data: enrich(sampleData()), source: "sample", savedAt: null };
    });
  return pending;
}

export function retryLoad() { pending = null; return loadData(); }

function enrich(data) {
  for (const c of data.commodities || []) c.category = categoryOf(c.id, c.category);
  for (const q of data.quotes || []) if (q.commodity) q.commodity.category = categoryOf(q.commodity.id, q.commodity.category);
  data.markets = (data.markets || []).filter((market) => !REMOVED_MARKET_IDS.has(market.id));
  data.quotes = (data.quotes || []).filter((quote) => !REMOVED_MARKET_IDS.has(quote.market?.id));
  for (const m of data.markets || []) if (!m.hours) m.hours = MARKET_DAYS[m.id];
  if (data.stats) data.stats.markets = data.markets.length;
  return data;
}

/* ------------------------------ sample data ------------------------------- */
export const SAMPLE_MARKETS = DEALZ_MARKETS.map((market) => ({
  ...market,
  address: market.area,
  categories: [],
  description: "Market listing; confirm trading details locally.",
  openingHours: "Not confirmed",
}));
const WEEK = { days: [1, 2, 3, 4, 5, 6], open: "08:00", close: "18:00" };
const SAMPLE_BUSINESSES = [
  { id: "biz-1", name: "Sabon Gari Grains Depot", category: "Wholesaler", area: "Yola South", lat: 9.204, lng: 12.497, verified: true, phone: "+2348030000101", hours: WEEK },
  { id: "biz-2", name: "Jimeta Fresh Foods", category: "Grocery Shop", area: "Jimeta", lat: 9.276, lng: 12.453, verified: true, phone: "+2348030000102", hours: { days: [0, 1, 2, 3, 4, 5, 6], open: "07:30", close: "21:00" } },
  { id: "biz-3", name: "Adamawa Agro Inputs", category: "Agricultural Supplier", area: "Girei", lat: 9.337, lng: 12.543, verified: false, phone: "+2348030000103", hours: WEEK },
  { id: "biz-6", name: "Hauwa's Kitchen", category: "Restaurant", area: "Jimeta", lat: 9.273, lng: 12.45, verified: true, phone: "+2348030000106", hours: { days: [0, 1, 2, 3, 4, 5, 6], open: "10:00", close: "22:00" } },
  { id: "biz-8", name: "Bekaji Pharmacy", category: "Pharmacy", area: "Yola North", lat: 9.258, lng: 12.466, verified: true, phone: "+2348030000108", hours: { days: [0, 1, 2, 3, 4, 5, 6], open: "08:00", close: "22:00" } },
  { id: "biz-9", name: "Modibbo Electronics", category: "Electronics Shop", area: "Jimeta", lat: 9.275, lng: 12.455, verified: false, phone: "+2348030000109", hours: WEEK },
];

export function sampleData() {
  const commodities = CATALOG_COMMODITIES;
  return {
    sample: true,
    markets: SAMPLE_MARKETS.map((m) => ({ ...m, hours: MARKET_DAYS[m.id] })),
    commodities, quotes: [], businesses: SAMPLE_BUSINESSES, announcements: [], alerts: [],
    stats: { markets: SAMPLE_MARKETS.length, commodities: commodities.length, businesses: SAMPLE_BUSINESSES.length },
    categories: CATEGORIES,
  };
}
