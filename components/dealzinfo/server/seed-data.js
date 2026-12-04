import { MARKET_DAYS } from "../public/js/features/catalog.js";
import { CATALOG_CATEGORIES, CATALOG_COMMODITIES } from "../catalog-data.js";

// Realistic Yola sample dataset used by scripts/seed.js.

export const MARKETS = [
  {
    id: "mkt-yola-main",
    name: "Modibbo Adama Central Market",
    area: "Yola",
    address: "Atiku Abubakar Way, Yola Town",
    lat: 9.2035,
    lng: 12.4954,
    openingHours: "Mon–Sat, 7:00 AM – 6:00 PM",
    description: "General market trading grains, cereals, legumes, foodstuffs, produce, meat, fish, spices, household goods, clothing and other merchandise.",
    phone: "+2348030000001",
    categories: ["General merchandise"],
    marketType: "General",
    specializations: ["Grains and cereals", "Legumes", "Foodstuffs", "Vegetables", "Fruits", "Meat", "Fish", "Spices", "Household goods", "Clothing", "General merchandise"],
    catalogueManaged: true,
    createdAt: "2024-01-10T08:00:00.000Z",
  },
  {
    id: "mkt-jimeta",
    name: "Jimeta Ultra Modern Market",
    area: "Jimeta",
    address: "Galadima Aminu Way, Jimeta",
    lat: 9.2762,
    lng: 12.4526,
    openingHours: "Daily, 6:30 AM – 7:00 PM",
    description: "Modern market trading general merchandise, foodstuffs, provisions, grains, produce, meat, fish, household goods, clothing and retail and wholesale products.",
    phone: "+2348030000002",
    categories: ["General merchandise"],
    marketType: "General",
    specializations: ["General merchandise", "Foodstuffs", "Provisions", "Grains", "Vegetables", "Fruits", "Meat", "Fish", "Household goods", "Clothing", "Retail", "Wholesale"],
    catalogueManaged: true,
    createdAt: "2024-01-10T08:00:00.000Z",
  },
  {
    id: "mkt-kasuwan-tike",
    name: "Kasuwan Tike",
    area: "Yola North",
    address: "Kasuwan Tike Road, Yola North",
    lat: 9.2565,
    lng: 12.4402,
    openingHours: "Mon–Sat, 7:00 AM – 5:30 PM",
    description: "Neighbourhood market known for fresh vegetables, tomatoes, pepper and fruits.",
    categories: ["Food", "Household"],
    catalogueManaged: false,
    createdAt: "2024-02-02T08:00:00.000Z",
  },
  {
    id: "mkt-mubi-road",
    name: "Mubi Road Grains Market",
    area: "Girei",
    address: "Mubi Road, Girei LGA",
    lat: 9.3389,
    lng: 12.5537,
    openingHours: "Tue & Fri, 6:00 AM – 4:00 PM",
    description: "Periodic grains market where farmers from Girei and Song bring bulk produce.",
    categories: ["Grains", "Agricultural Inputs"],
    catalogueManaged: false,
    createdAt: "2024-03-14T08:00:00.000Z",
  },
  {
    id: "mkt-ngurore",
    name: "Ngurore Animals Market (Tiké)",
    area: "Ngurore, Adamawa State",
    address: "Ngurore, along Numan Road",
    lat: 9.1478,
    lng: 12.2724,
    openingHours: "Wed & Sun, 6:00 AM – 3:00 PM",
    description: "Livestock and animal market trading cattle, bulls, cows, calves, goats, sheep, rams, poultry, guinea fowl, donkeys, horses and other livestock.",
    categories: ["Livestock", "Food"],
    marketType: "Livestock",
    specializations: ["Cattle", "Goats", "Sheep", "Poultry", "Guinea fowl", "Donkeys", "Horses", "Other livestock"],
    catalogueManaged: true,
    createdAt: "2024-03-14T08:00:00.000Z",
  },
  {
    id: "mkt-numan",
    name: "Numan Central Market",
    area: "Numan",
    address: "Market Road, Numan",
    lat: 9.4646,
    lng: 12.0295,
    openingHours: "Daily, 7:00 AM – 6:00 PM",
    description: "Riverine market with strong fish, rice and vegetable trade along the Benue.",
    categories: ["Fish", "Food", "Grains"],
    catalogueManaged: false,
    createdAt: "2024-04-01T08:00:00.000Z",
  },
  {
    id: "mkt-kasuwan-gwari",
    name: "Grocery Market (Kasuwan Gwari)",
    area: "Bypass, Jimeta",
    address: "Bypass, Jimeta",
    openingHours: "Not provided",
    description: "Grocery and agricultural-produce market; listed specializations are starting classifications and do not imply verified availability.",
    categories: ["Groceries", "Agricultural produce"],
    marketType: "Grocery",
    specializations: ["Groceries", "Grains", "Cereals", "Legumes", "Groundnuts", "Foodstuffs", "Vegetables", "Fruits", "Spices", "Oils", "Agricultural produce"],
    catalogueManaged: true,
    createdAt: "2026-12-02T00:00:00.000Z",
  },
  {
    id: "mkt-jambutu",
    name: "Jambutu Market",
    area: "Jimeta",
    address: "Jambutu, Jimeta",
    openingHours: "Not provided",
    description: "Market for food commodities, agricultural produce and locally traded goods; availability is to be verified.",
    categories: ["Food", "Agricultural produce"],
    marketType: "General",
    specializations: ["Food commodities", "Agricultural produce", "Grains", "Legumes", "Vegetables", "Fruits", "Livestock-related products", "Meat", "Fish", "Locally traded goods"],
    catalogueManaged: true,
    createdAt: "2026-12-02T00:00:00.000Z",
  },
];

export const COMMODITIES = CATALOG_COMMODITIES.map((commodity) => ({
  ...commodity,
  createdAt: "2026-12-02T00:00:00.000Z",
}));

export const BUSINESSES = [
  { id: "biz-1", name: "Sabon Gari Grains Depot", category: "Wholesaler", description: "Bulk grains wholesaler supplying rice, maize and millet to retailers across Yola.", area: "Yola South", address: "Beside Yola Main Market, Yola Town", lat: 9.2049, lng: 12.4971, phone: "+2348030000101", whatsapp: "+2348030000101", openingHours: "Mon–Sat, 7:30 AM – 6:00 PM", products: ["Rice", "Maize", "Millet", "Sorghum"], verified: true, approved: true, createdAt: "2024-05-02T08:00:00.000Z" },
  { id: "biz-2", name: "Jimeta Fresh Foods", category: "Grocery Shop", description: "Neighbourhood grocery stocking foodstuff, spices and household essentials.", area: "Jimeta", address: "Galadima Aminu Way, Jimeta", lat: 9.2779, lng: 12.4548, phone: "+2348030000102", whatsapp: "+2348030000102", openingHours: "Daily, 8:00 AM – 8:00 PM", products: ["Garri", "Rice", "Beans", "Spices"], verified: true, approved: true, createdAt: "2024-05-19T08:00:00.000Z" },
  { id: "biz-3", name: "Adamawa Agro Inputs", category: "Agricultural Supplier", description: "Fertilizer, improved seeds, agro-chemicals and small farm tools.", area: "Girei", address: "Mubi Road, Girei", lat: 9.3372, lng: 12.5512, phone: "+2348030000103", openingHours: "Mon–Fri, 8:00 AM – 5:00 PM", products: ["NPK Fertilizer", "Urea", "Maize seed", "Sprayers"], verified: true, approved: true, createdAt: "2024-06-04T08:00:00.000Z" },
  { id: "biz-4", name: "Ngurore Livestock Traders Union", category: "Farmer", description: "Cooperative of cattle, sheep and goat traders operating on market days.", area: "Ngurore", address: "Ngurore Livestock Market", lat: 9.1489, lng: 12.2741, phone: "+2348030000104", whatsapp: "+2348030000104", openingHours: "Wed & Sun, 6:00 AM – 3:00 PM", products: ["Cattle", "Sheep", "Goats"], verified: true, approved: true, createdAt: "2024-06-21T08:00:00.000Z" },
  { id: "biz-5", name: "Benue Fresh Fish Point", category: "Retailer", description: "Fresh and smoked river fish supplied daily from Numan landing sites.", area: "Numan", address: "Market Road, Numan", lat: 9.4661, lng: 12.0311, phone: "+2348030000105", whatsapp: "+2348030000105", openingHours: "Daily, 6:30 AM – 5:00 PM", products: ["Tilapia", "Catfish", "Smoked fish"], verified: false, approved: true, createdAt: "2024-07-08T08:00:00.000Z" },
  { id: "biz-6", name: "Hauwa's Kitchen", category: "Restaurant", description: "Local dishes, tuwo and rice specials with delivery around Jimeta.", area: "Jimeta", address: "Ahmadu Bello Way, Jimeta", lat: 9.2731, lng: 12.4589, phone: "+2348030000106", whatsapp: "+2348030000106", openingHours: "Daily, 9:00 AM – 9:00 PM", products: ["Tuwo", "Jollof rice", "Miyan kuka"], verified: true, approved: true, createdAt: "2024-07-25T08:00:00.000Z" },
  { id: "biz-7", name: "Yola Blocks & Cement", category: "Building Materials", description: "Cement, blocks, iron rods and roofing sheets for small builders.", area: "Yola North", address: "Bekaji, Yola North", lat: 9.2603, lng: 12.4623, phone: "+2348030000107", openingHours: "Mon–Sat, 7:00 AM – 6:00 PM", products: ["Cement", "Blocks", "Rods", "Roofing sheets"], verified: true, approved: true, createdAt: "2024-08-11T08:00:00.000Z" },
  { id: "biz-8", name: "Bekaji Pharmacy", category: "Pharmacy", description: "Registered community pharmacy with prescription and OTC medicines.", area: "Yola North", address: "Bekaji Junction, Yola North", lat: 9.2588, lng: 12.4655, phone: "+2348030000108", openingHours: "Daily, 8:00 AM – 9:00 PM", products: ["Prescription drugs", "OTC medicine", "First aid"], verified: true, approved: true, createdAt: "2024-08-30T08:00:00.000Z" },
  { id: "biz-9", name: "Modibbo Electronics", category: "Electronics Shop", description: "Phones, accessories, solar lamps and small appliance repairs.", area: "Jimeta", address: "Atiku Abubakar Way, Jimeta", lat: 9.2755, lng: 12.4497, phone: "+2348030000109", whatsapp: "+2348030000109", openingHours: "Mon–Sat, 9:00 AM – 7:00 PM", products: ["Phones", "Solar lamps", "Accessories"], verified: false, approved: true, createdAt: "2024-09-15T08:00:00.000Z" },
  { id: "biz-10", name: "Ali Auto Works", category: "Mechanic", description: "General vehicle repairs, diagnostics and roadside recovery.", area: "Yola South", address: "Numan Road, Yola South", lat: 9.1902, lng: 12.4711, phone: "+2348030000110", openingHours: "Mon–Sat, 8:00 AM – 6:00 PM", products: ["Engine repair", "Diagnostics", "Recovery"], verified: false, approved: true, createdAt: "2024-10-02T08:00:00.000Z" },
  { id: "biz-11", name: "Zainab Tailoring House", category: "Tailor", description: "Ready-to-wear and bespoke tailoring for men and women.", area: "Yola Town", address: "Rumde, Yola Town", lat: 9.2088, lng: 12.4869, phone: "+2348030000111", whatsapp: "+2348030000111", openingHours: "Mon–Sat, 9:00 AM – 7:00 PM", products: ["Kaftan", "Uniforms", "Alterations"], verified: true, approved: true, createdAt: "2024-10-20T08:00:00.000Z" },
  { id: "biz-12", name: "Yola Swift Logistics", category: "Transportation", description: "Intra-city haulage of farm produce and market goods.", area: "Jimeta", address: "Kofare, Yola South", lat: 9.2299, lng: 12.4622, phone: "+2348030000112", whatsapp: "+2348030000112", openingHours: "Daily, 6:00 AM – 8:00 PM", products: ["Haulage", "Produce transport", "Market delivery"], verified: false, approved: false, createdAt: "2025-01-14T08:00:00.000Z" },
];

export const ANNOUNCEMENTS = [
  { id: "ann-1", kind: "announcement", title: "Ngurore livestock market day moved to Sunday", body: "Traders should note that the mid-week livestock session now closes by 3:00 PM.", createdAt: "2026-08-16T09:00:00.000Z", featured: true },
  { id: "ann-2", kind: "notice", title: "Grain survey underway in Girei", body: "Field enumerators are collecting bulk grain prices at Mubi Road market this week.", createdAt: "2026-08-12T09:00:00.000Z", featured: false },
  { id: "ann-3", kind: "notice", title: "Price records are not generated", body: "DealzInfo does not generate sample prices. Price updates are recorded from market observations and verified before comparison.", createdAt: "2026-08-10T09:00:00.000Z", featured: true },
];

export const SUBMISSIONS = [];

export const FEATURED = {
  markets: ["mkt-yola-main", "mkt-jimeta"],
  businesses: ["biz-1", "biz-3"],
};

// v4 feature seeds
const WEEK = { days: [1, 2, 3, 4, 5, 6], open: "08:00", close: "18:00" };
const ALL_WEEK = { days: [0, 1, 2, 3, 4, 5, 6], open: "08:00", close: "21:00" };
export const BUSINESS_HOURS = { "biz-1": WEEK, "biz-2": ALL_WEEK, "biz-3": WEEK, "biz-4": { days: [0, 3], open: "07:00", close: "15:00" }, "biz-5": WEEK, "biz-6": { days: [0, 1, 2, 3, 4, 5, 6], open: "10:00", close: "22:00" }, "biz-7": WEEK, "biz-8": ALL_WEEK, "biz-9": WEEK, "biz-10": WEEK, "biz-11": WEEK, "biz-12": ALL_WEEK };
export const SEED_MARKET_DAYS = MARKET_DAYS;
export const REVIEWS = [
  { id: "rev-1", businessId: "biz-1", name: "Aminu", rating: 5, comment: "Fair prices on bags of rice and honest weighing.", status: "approved", createdAt: "2026-09-02T10:00:00.000Z" },
  { id: "rev-2", businessId: "biz-1", name: "Halima", rating: 4, comment: "Good stock, a bit busy on Saturdays.", status: "approved", createdAt: "2026-09-10T10:00:00.000Z" },
  { id: "rev-3", businessId: "biz-6", name: "Ibrahim", rating: 5, comment: "Best tuwo in Jimeta and quick delivery.", status: "approved", createdAt: "2026-09-12T10:00:00.000Z" },
  { id: "rev-4", businessId: "biz-8", name: "Grace", rating: 4, comment: "Helpful pharmacist, open late.", status: "approved", createdAt: "2026-09-15T10:00:00.000Z" },
];
export const EVENTS = [
  { id: "evt-1", title: "Ngurore big livestock day before Sallah", date: "2026-11-15", marketId: "mkt-ngurore", note: "Sample event — expect large crowds." },
];
export const DEFAULT_FARE_PER_KM = { walking: 0, keke: 120, okada: 150, taxi: 250 };
