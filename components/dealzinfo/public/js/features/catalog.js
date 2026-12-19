// Shared reference data for the feature layer: item icons + photos, categories,
// seasonal notes, market days, currencies and transport fares.

export const IMG_BASE = "../public/img/items/";

export const CATEGORIES = [
  { id: "Grains", label: "Grains & legumes", icon: "wheat-awn", tint: "#b7892b", cover: "cmd-rice" },
  { id: "Vegetables", label: "Vegetables", icon: "carrot", tint: "#2f8a4c", cover: "cmd-tomato" },
  { id: "Tubers", label: "Tubers & flour", icon: "seedling", tint: "#8a5a2b", cover: "cmd-yam" },
  { id: "Oils", label: "Cooking oils", icon: "bottle-droplet", tint: "#c9861a", cover: "cmd-palm-oil" },
  { id: "Livestock", label: "Livestock & meat", icon: "cow", tint: "#7a4a33", cover: "cmd-cattle" },
  { id: "Fish", label: "Fish", icon: "fish", tint: "#2b6f8a", cover: "cmd-fish" },
  { id: "Fuel", label: "Fuel", icon: "gas-pump", tint: "#a33b2b", cover: "cmd-petrol" },
  { id: "Household", label: "Household", icon: "box-open", tint: "#6b5b8a", cover: "cmd-sugar" },
  { id: "Building Materials", label: "Building materials", icon: "trowel-bricks", tint: "#6b6b6b", cover: "cmd-cement" },
  { id: "Agricultural Inputs", label: "Farm inputs", icon: "tractor", tint: "#3d7a2b", cover: "cmd-fertilizer" },
];

// id -> { name, icon, category, season } ; every id has a photo at IMG_BASE + id + ".jpg"
export const ITEMS = {
  "cmd-rice": { name: "Rice (local)", icon: "bowl-rice", category: "Grains", season: "harvest" },
  "cmd-maize": { name: "Maize", icon: "wheat-awn", category: "Grains", season: "harvest" },
  "cmd-beans": { name: "Beans (cowpea)", icon: "seedling", category: "Grains", season: "harvest" },
  "cmd-millet": { name: "Millet", icon: "wheat-awn", category: "Grains", season: "harvest" },
  "cmd-sorghum": { name: "Sorghum (guinea corn)", icon: "wheat-awn", category: "Grains", season: "harvest" },
  "cmd-groundnut": { name: "Groundnuts", icon: "seedling", category: "Grains", season: "harvest" },
  "cmd-garri": { name: "Garri", icon: "bowl-food", category: "Tubers", season: "steady" },
  "cmd-yam": { name: "Yam", icon: "seedling", category: "Tubers", season: "yam" },
  "cmd-potato": { name: "Irish Potatoes", icon: "seedling", category: "Tubers", season: "steady" },
  "cmd-onion": { name: "Onions", icon: "circle", category: "Vegetables", season: "dry" },
  "cmd-tomato": { name: "Tomatoes", icon: "apple-whole", category: "Vegetables", season: "dry" },
  "cmd-pepper": { name: "Pepper (dried)", icon: "pepper-hot", category: "Vegetables", season: "dry" },
  "cmd-vegetables": { name: "Leafy Vegetables", icon: "leaf", category: "Vegetables", season: "rainy" },
  "cmd-cattle": { name: "Cattle (medium bull)", icon: "cow", category: "Livestock", season: "festive" },
  "cmd-goat": { name: "Goat", icon: "paw", category: "Livestock", season: "festive" },
  "cmd-sheep": { name: "Sheep (ram)", icon: "paw", category: "Livestock", season: "festive" },
  "cmd-poultry": { name: "Live Chicken", icon: "egg", category: "Livestock", season: "festive" },
  "cmd-fish": { name: "Fresh Fish (tilapia)", icon: "fish", category: "Fish", season: "fish" },
  "cmd-palm-oil": { name: "Palm Oil", icon: "bottle-droplet", category: "Oils", season: "steady" },
  "cmd-groundnut-oil": { name: "Groundnut Oil", icon: "bottle-droplet", category: "Oils", season: "harvest" },
  "cmd-petrol": { name: "Petrol (PMS)", icon: "gas-pump", category: "Fuel", season: "fuel" },
  "cmd-diesel": { name: "Diesel (AGO)", icon: "gas-pump", category: "Fuel", season: "fuel" },
  "cmd-sugar": { name: "Sugar", icon: "cubes", category: "Household", season: "ramadan" },
  "cmd-salt": { name: "Salt", icon: "jar", category: "Household", season: "steady" },
  "cmd-cement": { name: "Cement", icon: "trowel-bricks", category: "Building Materials", season: "building" },
  "cmd-fertilizer": { name: "NPK Fertilizer", icon: "sack-xmark", category: "Agricultural Inputs", season: "planting" },
};

export const categoryOf = (id, fallback) => ITEMS[id]?.category || fallback || "Household";
export const categoryInfo = (cat) => CATEGORIES.find((c) => c.id === cat) || CATEGORIES[7];
export const iconOf = (id, cat) => ITEMS[id]?.icon || categoryInfo(categoryOf(id, cat)).icon;
export const imageOf = (id) => (ITEMS[id] ? `${IMG_BASE}${id}.jpg` : null);

/* ---------------------------- seasonal guidance --------------------------- */
// Month index 0 = January. [trend, reason]
const SEASONS = {
  harvest: { 0: ["down", "Fresh harvest stock keeps grain prices lower"], 1: ["steady", "Post-harvest supply still good"], 4: ["up", "Stores emptying before planting"], 5: ["up", "Lean season — grain prices usually rise"], 6: ["up", "Lean season peak"], 7: ["up", "Lean season — highest prices of the year"], 8: ["steady", "Early new crop arriving"], 9: ["down", "Harvest begins — prices start easing"], 10: ["down", "Main harvest — usually cheapest months"], 11: ["down", "Harvest supply is strong"] },
  dry: { 0: ["down", "Dry-season irrigated supply is high"], 1: ["down", "Plenty of supply from fadama farms"], 2: ["steady", "Supply steady"], 5: ["up", "Rains reduce supply and spoil stock"], 6: ["up", "Rainy season — transport and spoilage push prices up"], 7: ["up", "Scarcity common in rainy months"], 10: ["down", "Dry-season produce returns"], 11: ["down", "Good supply"] },
  rainy: { 5: ["down", "Rains bring plenty of greens"], 6: ["down", "Peak supply"], 7: ["down", "Peak supply"], 0: ["up", "Dry season — greens are scarcer"], 1: ["up", "Dry season — greens are scarcer"], 2: ["up", "Hot season — limited supply"] },
  yam: { 7: ["down", "New yam season begins"], 8: ["down", "New yam plentiful"], 3: ["up", "Old stock running out"], 4: ["up", "Scarcity before new yam"] },
  festive: { 11: ["up", "Christmas demand raises livestock prices"], 2: ["up", "Ramadan and Sallah demand (date varies)"], 5: ["up", "Eid-el-Kabir (Sallah) demand for rams (date varies)"] },
  fish: { 8: ["down", "High river levels — good catch"], 9: ["down", "Good catch after the rains"], 3: ["up", "Low water — smaller catch"] },
  ramadan: { 2: ["up", "Ramadan demand for sugar and drinks (date varies)"], 11: ["up", "Festive baking and drinks"] },
  fuel: {},
  building: { 0: ["up", "Dry season building activity"], 1: ["up", "Peak building season"], 6: ["down", "Rainy season slows construction"], 7: ["down", "Rainy season slows construction"] },
  planting: { 4: ["up", "Planting season demand"], 5: ["up", "Planting season demand"], 10: ["down", "Off-season — lower demand"] },
  steady: {},
};

export function seasonalNote(id, month = new Date().getMonth()) {
  const key = ITEMS[id]?.season || "steady";
  const entry = SEASONS[key]?.[month];
  if (!entry) return { trend: "steady", text: "No strong seasonal pattern expected this month." };
  return { trend: entry[0], text: entry[1] };
}

export function seasonalYear(id) {
  return Array.from({ length: 12 }, (_, m) => seasonalNote(id, m));
}

/* ------------------------------ market days ------------------------------- */
// Fictional placeholder schedules; replace with verified details before relying on them.
// The admin can override these defaults via /api/dealz/calendar.
export const MARKET_DAYS = {
  "mkt-yola-main": { days: [1, 3, 6], open: "07:00", close: "18:00", busy: "Saturday mornings", bigDay: 6 },
  "mkt-jimeta": { days: [0, 1, 2, 3, 4, 5, 6], open: "06:30", close: "19:00", busy: "Weekday evenings", bigDay: 3 },
  "mkt-kasuwan-tike": { days: [2, 4, 5], open: "07:00", close: "17:30", busy: "Friday afternoons", bigDay: 5 },
  "mkt-mubi-road": { days: [1, 3, 6], open: "07:00", close: "17:00", busy: "Wednesday grain day", bigDay: 3 },
  "mkt-ngurore": { days: [0, 3], open: "07:00", close: "15:00", busy: "Sunday livestock day", bigDay: 0 },
  "mkt-numan": { days: [1, 2, 4, 6], open: "07:00", close: "18:00", busy: "Thursday fish landing", bigDay: 4 },
};

export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** hours: { days:[0-6], open:"HH:MM", close:"HH:MM" } */
export function openStatus(hours, now = new Date()) {
  if (!hours?.days) return { open: null, text: "Hours not provided" };
  const minutes = now.getHours() * 60 + now.getMinutes();
  const toMin = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
  const fmt = (s) => { const [h, m] = s.split(":").map(Number); const ap = h >= 12 ? "pm" : "am"; return `${((h + 11) % 12) + 1}${m ? ":" + String(m).padStart(2, "0") : ""}${ap}`; };
  const today = now.getDay();
  if (hours.days.includes(today) && minutes >= toMin(hours.open) && minutes < toMin(hours.close)) {
    return { open: true, text: `Open now · closes ${fmt(hours.close)}` };
  }
  for (let i = 0; i < 8; i++) {
    const d = (today + i) % 7;
    if (!hours.days.includes(d)) continue;
    if (i === 0 && minutes < toMin(hours.open)) return { open: false, text: `Closed · opens ${fmt(hours.open)} today` };
    if (i > 0) return { open: false, text: `Closed · opens ${DAY_NAMES[d]} ${fmt(hours.open)}` };
  }
  return { open: false, text: "Closed" };
}

/* ------------------------------- currencies ------------------------------- */
export const CURRENCIES = [
  { code: "NGN", name: "Nigerian Naira", country: "Nigeria", flag: "🇳🇬", symbol: "₦" },
  { code: "USD", name: "US Dollar", country: "United States", flag: "🇺🇸", symbol: "$" },
  { code: "GBP", name: "British Pound", country: "United Kingdom", flag: "🇬🇧", symbol: "£" },
  { code: "EUR", name: "Euro", country: "Eurozone", flag: "🇪🇺", symbol: "€" },
  { code: "XAF", name: "CFA Franc", country: "Cameroon", flag: "🇨🇲", symbol: "FCFA" },
  { code: "SAR", name: "Saudi Riyal", country: "Saudi Arabia", flag: "🇸🇦", symbol: "﷼" },
  { code: "AED", name: "UAE Dirham", country: "United Arab Emirates", flag: "🇦🇪", symbol: "د.إ" },
  { code: "CNY", name: "Chinese Yuan", country: "China", flag: "🇨🇳", symbol: "¥" },
  { code: "GHS", name: "Ghanaian Cedi", country: "Ghana", flag: "🇬🇭", symbol: "₵" },
  { code: "ZAR", name: "South African Rand", country: "South Africa", flag: "🇿🇦", symbol: "R" },
  { code: "CAD", name: "Canadian Dollar", country: "Canada", flag: "🇨🇦", symbol: "C$" },
  { code: "INR", name: "Indian Rupee", country: "India", flag: "🇮🇳", symbol: "₹" },
];
// Units of each currency per 1 NGN (sample fallback only).
export const SAMPLE_RATES = { NGN: 1, USD: 0.00066, GBP: 0.00051, EUR: 0.00061, XAF: 0.4, SAR: 0.00248, AED: 0.00243, CNY: 0.0047, GHS: 0.0097, ZAR: 0.0119, CAD: 0.0009, INR: 0.055 };

/* ------------------------------ transport -------------------------------- */
export const AREAS = [
  { id: "jimeta", name: "Jimeta", lat: 9.2762, lng: 12.4526 },
  { id: "yola-town", name: "Yola Town", lat: 9.2088, lng: 12.4869 },
  { id: "bekaji", name: "Bekaji", lat: 9.2588, lng: 12.4669 },
  { id: "karewa", name: "Karewa", lat: 9.2845, lng: 12.4382 },
  { id: "girei", name: "Girei", lat: 9.3372, lng: 12.5437 },
  { id: "numan", name: "Numan", lat: 9.4661, lng: 12.0322 },
  { id: "mubi-road", name: "Mubi Road", lat: 9.31, lng: 12.5 },
];
// Naira per km (one way) — sample estimates, admin-editable.
export const DEFAULT_FARES = { walking: 0, keke: 120, okada: 150, taxi: 250 };
