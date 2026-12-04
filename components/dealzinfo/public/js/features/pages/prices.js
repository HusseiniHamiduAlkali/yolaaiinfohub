// Prices page: category chips (11), photo cards (39), confidence (12), seasonal notes (14), share (28).
import { confidenceBadge, el, emptyBox, formatNaira, icon, itemVisual, section, skeletonGrid, sourceNotice } from "../kit.js";
import { loadData, retryLoad } from "../data.js";
import { api } from "../../api.js";
import { CATALOG_CATEGORIES } from "../../../catalog-data.js";
import { CATEGORIES, categoryInfo, categoryOf, seasonalNote } from "../catalog.js";
import { changeBadge } from "../../ui.js";
import { isWatched, pairKey, toggleWatch } from "../../local.js";
import { shareButton } from "../share.js";

export function seasonChip(id) {
  const s = seasonalNote(id);
  const ic = s.trend === "up" ? "arrow-trend-up" : s.trend === "down" ? "arrow-trend-down" : "minus";
  return el("p", { class: `season-chip season-${s.trend}`, title: "General seasonal guidance, not a forecast" }, [icon("calendar-week"), " This month: ", icon(ic), ` ${s.text}`]);
}

export function quoteCard(q) {
  const key = pairKey(q.commodity.id, q.market.id);
  const follow = el("button", { class: "button button-outline button-sm", type: "button" });
  const paint = () => { const on = isWatched("pairs", key); follow.setAttribute("aria-pressed", String(on)); follow.replaceChildren(icon("star", on ? "fas" : "far"), on ? " Following" : " Follow"); };
  follow.onclick = () => { toggleWatch("pairs", key); window.dzTrack?.("watch", q.commodity.id); paint(); };
  paint();
  return el("article", { class: "card card-interactive quote-card" }, [
    itemVisual(q.commodity.id, { size: "md", name: q.commodity.name, category: q.commodity.category }),
    el("div", { class: "stack-sm" }, [
      el("div", { class: "card-head" }, [el("div", {}, [el("h3", { text: q.commodity.name }), el("p", { class: "tiny muted" }, [icon("store"), ` ${q.market.name}`])]), changeBadge(q.change, q.direction)]),
      el("p", { class: "price" }, [formatNaira(q.record.price), el("span", { class: "tiny muted", text: ` / ${q.record.unit}` })]),
      el("div", { class: "chip-row" }, [confidenceBadge(q), q.staleDays >= 3 && el("span", { class: "badge badge-warn" }, [icon("clock"), ` ${q.staleDays} days old`])]),
      seasonChip(q.commodity.id),
      el("div", { class: "chip-row" }, [follow, el("a", { class: "button button-outline button-sm", href: `/dealzinfo/trends.html?commodity=${q.commodity.id}` }, [icon("chart-line"), " Trend"])]),
    ]),
  ]);
}

export function categoryChips(active, onPick, available) {
  const row = el("div", { class: "chip-row cat-chips", role: "toolbar", "aria-label": "Categories" });
  const mk = (id, label, ic, tint) => el("button", { class: `chip${active === id ? " is-active" : ""}`, type: "button", "aria-pressed": String(active === id), style: tint ? `--tint:${tint}` : "", onclick: () => onPick(id) }, [icon(ic), ` ${label}`]);
  row.append(mk("all", "All", "border-all"));
  CATEGORIES.filter((c) => !available || available.has(c.id)).forEach((c) => row.append(mk(c.id, c.label, c.icon, c.tint)));
  return row;
}

export default async function prices(mount) {
  const params = new URLSearchParams(location.search);
  let cat = params.get("category") || "all";
  const only = params.get("commodity");
  const catalogueSection = el("div", { class: "stack" });
  const grid = skeletonGrid(6);
  const chipsBox = el("div");
  const searchInput = el("input", { type: "search", class: "input", placeholder: "Filter by item or market…", "aria-label": "Filter prices" });
  const tools = el("div", { class: "row row-between" }, [el("div", { class: "input-icon grow" }, [icon("filter"), searchInput])]);
  mount.append(catalogueSection, section("Live prices", "tags", [chipsBox, tools, grid], { sub: "Photos, confidence and seasonal notes for every price." }));

  const result = await loadData();
  const notice = sourceNotice(result, async () => { await retryLoad(); location.reload(); });
  if (notice) mount.prepend(notice);
  const cachedCategories = result.data.categories || [];
  const hasCatalogCategories = cachedCategories.some((category) =>
    (result.data.commodities || []).some((commodity) => commodity.categoryIds?.includes(category.id)));
  let catalog = {
    categories: hasCatalogCategories ? cachedCategories : CATALOG_CATEGORIES,
    commodities: result.data.commodities || [],
    markets: (result.data.markets || []).filter((market) => market.catalogueManaged),
    marketCommodities: result.data.marketCommodities || [],
  };
  try {
    catalog = await api.catalog();
  } catch {
    // Keep the catalogue browsable from saved/sample data when the API is offline.
  }
  const catalogueCategories = el("select", { class: "input", "aria-label": "Filter catalogue by category" }, [
    el("option", { value: "all", text: "All categories" }),
    ...(catalog.categories || []).map((category) => el("option", { value: category.id, text: category.name })),
  ]);
  const catalogueMarkets = el("select", { class: "input", "aria-label": "Show availability at market" }, [
    el("option", { value: "all", text: "All catalogue markets" }),
    ...(catalog.markets || []).map((market) => el("option", { value: market.id, text: market.name })),
  ]);
  const availabilityFilter = el("select", { class: "input", "aria-label": "Filter by recorded availability" }, [
    ["all", "Any availability"],
    ["available", "Available"],
    ["not_sold", "Not sold"],
    ["temporarily_unavailable", "Temporarily unavailable"],
    ["seasonal", "Seasonal"],
    ["unrecorded", "Not recorded"],
  ].map(([value, label]) => el("option", { value, text: label })));
  const catalogueSearch = el("input", { class: "input", type: "search", placeholder: "Search commodities or varieties…", "aria-label": "Search commodity catalogue" });
  const catalogueResults = el("div", { class: "grid grid-3" });
  const categoryName = (id) => catalog.categories?.find((category) => category.id === id)?.name || "";
  const catalogueMarketIds = new Set((catalog.markets || []).map((market) => market.id));
  const availabilityLabel = (value) => ({
    available: "Available",
    not_sold: "Not sold here",
    temporarily_unavailable: "Temporarily unavailable",
    seasonal: "Seasonal",
    unknown: "Not yet confirmed",
  })[value] || "Availability not recorded";
  const availability = (commodity, marketId) => {
    const records = (catalog.marketCommodities || []).filter((record) =>
      record.commodityId === commodity.id &&
      catalogueMarketIds.has(record.marketId) &&
      (marketId === "all" || record.marketId === marketId));
    if (marketId === "all") return records;
    return records.slice(0, 1);
  };
  function renderCatalogue() {
    const term = catalogueSearch.value.trim().toLocaleLowerCase();
    const rows = (catalog.commodities || []).filter((commodity) => {
      const categories = commodity.categoryIds?.length ? commodity.categoryIds : [commodity.categoryId];
      const matchesCategory = catalogueCategories.value === "all" || categories.includes(catalogueCategories.value);
      const matchesSearch = !term || `${commodity.name} ${commodity.localName || ""} ${(commodity.aliases || []).join(" ")} ${(commodity.variants || []).join(" ")}`.toLocaleLowerCase().includes(term);
      const records = availability(commodity, catalogueMarkets.value);
      const matchesAvailability = availabilityFilter.value === "all" ||
        (availabilityFilter.value === "unrecorded" ? records.length === 0 : records.some((record) => record.availability === availabilityFilter.value));
      return matchesCategory && matchesSearch && matchesAvailability;
    });
    catalogueResults.replaceChildren(...(rows.length ? rows.map((commodity) => {
      const records = availability(commodity, catalogueMarkets.value);
      const statusText = catalogueMarkets.value === "all"
        ? records.length
          ? `${records.length} market availability record${records.length === 1 ? "" : "s"}`
          : "Availability not recorded"
        : records[0]
          ? `${availabilityLabel(records[0].availability)}${records[0].units?.length ? ` · ${records[0].units.join(", ")}` : ""}`
          : "Availability not recorded";
      const visual = commodity.image
        ? el("img", { src: commodity.image, alt: "", loading: "lazy", style: "width:3.25rem;height:3.25rem;object-fit:cover;border-radius:.75rem" })
        : el("span", { class: "head-icon" }, [icon(commodity.icon || "basket-shopping")]);
      return el("article", { class: "card stack-sm" }, [
        el("div", { class: "row" }, [visual, el("div", {}, [
          el("h3", { text: commodity.name }),
          commodity.localName && el("p", { class: "tiny muted", text: commodity.localName }),
        ])]),
        el("p", { class: "tiny muted", text: categories.map(categoryName).filter(Boolean).join(" · ") || "Commodity" }),
        commodity.variants?.length && el("p", { class: "small", text: `Varieties: ${commodity.variants.join(", ")}` }),
        el("p", { class: "small muted" }, [icon("scale-balanced"), ` Units: ${(commodity.units || []).join(", ")}`]),
        el("p", { class: "small muted" }, [icon("store"), ` ${statusText}`]),
        el("div", { class: "chip-row" }, [
          el("a", { class: "button button-outline button-sm", href: `/dealzinfo/prices.html?commodity=${encodeURIComponent(commodity.id)}` }, [icon("tag"), " Current prices"]),
          el("a", { class: "button button-outline button-sm", href: `/dealzinfo/trends.html?commodity=${encodeURIComponent(commodity.id)}` }, [icon("chart-line"), " Price history"]),
        ]),
      ]);
    }) : [emptyBox("No commodities match", "Try changing the catalogue filters.")]));
  }
  [catalogueCategories, catalogueMarkets, availabilityFilter].forEach((control) => control.addEventListener("change", renderCatalogue));
  catalogueSearch.addEventListener("input", renderCatalogue);
  catalogueSection.append(section("Commodity catalogue", "basket-shopping", [
    el("p", { class: "small muted", text: "Browse commodities, categories and measurement units. Market availability is shown only when it has been recorded; missing entries do not imply that an item is unavailable." }),
    el("div", { class: "grid grid-4" }, [catalogueSearch, catalogueCategories, catalogueMarkets, availabilityFilter]),
    catalogueResults,
  ], { sub: "Browse the catalogue and check recorded market availability." }));
  renderCatalogue();

  const quotes = result.data.quotes || [];
  const available = new Set(quotes.map((q) => categoryOf(q.commodity.id, q.commodity.category)));

  function visible() {
    const term = searchInput.value.trim().toLowerCase();
    return quotes.filter((q) =>
      (cat === "all" || categoryOf(q.commodity.id, q.commodity.category) === cat) &&
      (!only || q.commodity.id === only) &&
      (!term || `${q.commodity.name} ${q.market.name}`.toLowerCase().includes(term)));
  }
  function render() {
    chipsBox.replaceChildren(categoryChips(cat, (c) => { cat = c; render(); }, available));
    const rows = visible();
    grid.removeAttribute("aria-hidden");
    grid.replaceChildren(...(rows.length ? rows.map(quoteCard) : [emptyBox("No prices match", "Try another category or clear the filter.", { href: "/dealzinfo/submit.html", label: "Report a price" })]));
  }
  searchInput.addEventListener("input", render);
  tools.append(shareButton(() => {
    const rows = visible().slice(0, 12);
    return { title: cat === "all" ? "Today's market prices" : `${categoryInfo(cat).label} prices`, subtitle: `${rows.length} prices · Yola markets · ${new Date().toLocaleDateString()}`, rows: rows.map((q) => [q.commodity.name, formatNaira(q.record.price), `${q.market.name} · per ${q.record.unit}`, q.direction]) };
  }));
  render();
}
