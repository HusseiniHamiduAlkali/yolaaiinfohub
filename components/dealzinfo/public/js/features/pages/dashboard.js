// Today in Yola dashboard (37) + rule-based market summary (15) + category tiles (11).
import { confidenceBadge, el, formatNaira, icon, itemVisual, section, skeletonGrid, sourceNotice } from "../kit.js";
import { loadData, request, retryLoad } from "../data.js";
import { CATEGORIES, categoryOf, imageOf, seasonalNote } from "../catalog.js";
import { formatSignedPercent } from "../../shared/format.js";

const QUICK = [
  ["basket-shopping", "Check prices", "/dealzinfo/prices.html"],
  ["coins", "Convert money", "/dealzinfo/currency.html"],
  ["cart-shopping", "Compare basket", "/dealzinfo/compare.html#basket"],
  ["camera", "Report a price", "/dealzinfo/submit.html"],
  ["location-dot", "Find a market", "/dealzinfo/map.html"],
  ["calendar-days", "Market days", "/dealzinfo/calendar.html"],
];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export function marketSummary(quotes) {
  if (!quotes.length) return "No prices have been reported yet today.";
  const sorted = [...quotes].sort((a, b) => b.change - a.change);
  const rise = sorted[0], fall = sorted.at(-1);
  const ups = quotes.filter((q) => q.direction === "up").length;
  const downs = quotes.filter((q) => q.direction === "down").length;
  const mood = ups > downs * 1.3 ? "Prices are mostly rising" : downs > ups * 1.3 ? "Prices are mostly easing" : "Prices are fairly steady";
  const season = seasonalNote(rise.commodity.id);
  return [
    `${mood} across ${new Set(quotes.map((q) => q.market.id)).size} Yola markets (${ups} up, ${downs} down).`,
    rise.change > 0.5 ? `${rise.commodity.name} rose the most, ${formatSignedPercent(rise.change)} at ${rise.market.name}.` : "",
    fall.change < -0.5 ? `${fall.commodity.name} fell the most, ${formatSignedPercent(fall.change)} at ${fall.market.name} — a good time to buy.` : "",
    season.trend !== "steady" ? `Seasonal note for ${rise.commodity.name.toLowerCase()}: ${season.text.toLowerCase()}.` : "",
  ].filter(Boolean).join(" ");
}

export default async function dashboard(mount) {
  const now = new Date();
  const head = el("section", { class: "today-band card" }, [
    el("div", {}, [
      el("p", { class: "eyebrow", text: now.toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) }),
      el("h2", {}, [`${greeting()} — here's `, el("span", { class: "gold-text", text: "Today in Yola" })]),
    ]),
    el("div", { class: "quick-grid" }, QUICK.map(([ic, label, href]) => el("a", { class: "quick-tile", href }, [el("span", { class: "quick-icon" }, [icon(ic)]), el("span", { text: label })]))),
  ]);
  const insights = skeletonGrid(4, "grid grid-4");
  const summary = el("div", { class: "card summary-card" }, [el("div", { class: "skeleton" })]);
  mount.append(head, section("Today's briefing", "newspaper", summary, { sub: "Written automatically from today's reported prices." }), section("Live insights", "bolt", insights));

  const result = await loadData();
  const { data } = result;
  const notice = sourceNotice(result, async () => { await retryLoad(); location.reload(); });
  if (notice) head.after(notice);
  const quotes = data.quotes || [];

  summary.replaceChildren(el("p", { class: "lead" }, [icon("quote-left", "fas", "gold-text"), " ", marketSummary(quotes)]));

  let usd = null;
  try { const r = await request("/rates"); usd = r?.rates?.USD ? 1 / r.rates.USD : null; } catch { /* offline */ }
  const sorted = [...quotes].sort((a, b) => b.change - a.change);
  const rise = sorted[0], fall = sorted.at(-1);
  const byMarket = {};
  for (const q of quotes) { const m = (byMarket[q.market.id] ??= { m: q.market, s: 0, n: 0 }); m.s += q.change; m.n++; }
  const cheapest = Object.values(byMarket).sort((a, b) => a.s / a.n - b.s / b.n)[0];
  const insight = (ic, label, value, note, id, cls = "") => el("article", { class: `card insight ${cls}` }, [
    id ? itemVisual(id, { size: "sm", name: value }) : el("span", { class: "head-icon" }, [icon(ic)]),
    el("p", { class: "label" }, [icon(ic), ` ${label}`]), el("p", { class: "value", text: value }), el("p", { class: "tiny muted", text: note }),
  ]);
  insights.replaceChildren(
    rise ? insight("arrow-trend-up", "Biggest rise", rise.commodity.name, `${formatSignedPercent(rise.change)} · ${rise.market.name}`, rise.commodity.id, "is-up") : "",
    fall ? insight("arrow-trend-down", "Biggest fall", fall.commodity.name, `${formatSignedPercent(fall.change)} · ${fall.market.name}`, fall.commodity.id, "is-down") : "",
    cheapest ? insight("store", "Cheapest market today", cheapest.m.name, "Lowest average price movement") : "",
    insight("dollar-sign", "US dollar", usd ? formatNaira(usd) : "—", usd ? "Official rate, per $1" : "Rates unavailable offline"),
  );
  insights.removeAttribute("aria-hidden");

  const counts = {};
  for (const c of data.commodities || []) { const k = categoryOf(c.id, c.category); counts[k] = (counts[k] || 0) + 1; }
  mount.append(section("Browse by category", "layer-group", el("div", { class: "cat-grid" }, CATEGORIES.filter((c) => counts[c.id]).map((c) =>
    el("a", { class: "cat-tile", href: `/dealzinfo/prices.html?category=${encodeURIComponent(c.id)}`, style: `--tint:${c.tint}` }, [
      el("img", { src: imageOf(c.cover), alt: "", loading: "lazy" }),
      el("span", { class: "cat-label" }, [icon(c.icon), ` ${c.label}`, el("small", { text: `${counts[c.id]} items` })]),
    ])))));

  mount.append(section("Latest prices", "tags", el("div", { class: "grid grid-3" }, quotes.slice().sort((a, b) => (a.staleDays ?? 0) - (b.staleDays ?? 0)).slice(0, 6).map((q) =>
    el("a", { class: "card card-interactive price-mini", href: `/dealzinfo/prices.html?commodity=${q.commodity.id}` }, [
      itemVisual(q.commodity.id, { size: "md", name: q.commodity.name }),
      el("div", { class: "stack-sm" }, [el("strong", { text: q.commodity.name }), el("span", { class: "tiny muted" }, [icon("store"), ` ${q.market.name}`]), el("span", { class: "price", text: formatNaira(q.record.price) }), confidenceBadge(q)]),
    ])))));
}
