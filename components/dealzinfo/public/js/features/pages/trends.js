// Trends: range buttons + interactive chart (13), seasonal year view (14), share (28).
import { el, formatNaira, icon, itemVisual, section } from "../kit.js";
import { loadData, request } from "../data.js";
import { ITEMS, seasonalYear } from "../catalog.js";
import { lineChart } from "../charts.js";
import { shareButton } from "../share.js";

const RANGES = [["7D", 7], ["30D", 30], ["3M", 90], ["6M", 180]];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default async function trends(mount) {
  const { data } = await loadData();
  const items = data.commodities?.length ? data.commodities : Object.entries(ITEMS).map(([id, v]) => ({ id, ...v }));
  let id = new URLSearchParams(location.search).get("commodity") || items[0].id;
  let days = 30;
  const sel = el("select", { class: "input", "aria-label": "Item" }, items.map((c) => el("option", { value: c.id, text: c.name, selected: c.id === id })));
  const unitSel = el("select", { class: "input", "aria-label": "Measurement unit" });
  const varietySel = el("select", { class: "input", "aria-label": "Variety" });
  const typeSel = el("select", { class: "input", "aria-label": "Price type" });
  const ranges = el("div", { class: "chip-row", role: "group", "aria-label": "Time range" });
  const chartBox = el("div", { class: "card stack" });
  const seasonBox = el("div", { class: "season-year" });
  let points = [];
  let unit = "";
  let variety = "";
  let priceType = "retail";

  function updateDimensions() {
    const commodity = items.find((item) => item.id === id);
    const quotes = (data.quotes || []).filter((quote) => quote.commodity.id === id);
    const units = [...new Set([...(commodity?.units || []), ...quotes.map((quote) => quote.record.unit).filter(Boolean)])];
    const varieties = [...new Set([...(commodity?.variants || []), ...quotes.map((quote) => quote.record.variety).filter(Boolean)])];
    unitSel.replaceChildren(
      el("option", { value: "__latest__", text: "Most recent quote's unit" }),
      ...units.map((value) => el("option", { value, text: value })),
    );
    varietySel.replaceChildren(
      el("option", { value: "__latest__", text: "Most recent quote's variety" }),
      el("option", { value: "", text: "Standard / no variety" }),
      ...varieties.map((value) => el("option", { value, text: value })),
    );
    typeSel.replaceChildren(
      el("option", { value: "__latest__", text: "Most recent quote's price type" }),
      el("option", { value: "retail", text: "Retail" }),
      el("option", { value: "wholesale", text: "Wholesale" }),
    );
  }

  async function load() {
    ranges.replaceChildren(...RANGES.map(([l, d]) => el("button", { class: `chip${d === days ? " is-active" : ""}`, type: "button", "aria-pressed": String(d === days), onclick: () => { days = d; load(); } }, [l])));
    chartBox.replaceChildren(el("div", { class: "skeleton", style: "height:260px" }));
    try {
      const params = new URLSearchParams({ commodityId: id, marketId: "all", days: String(days) });
      if (unitSel.value && unitSel.value !== "__latest__") params.set("unit", unitSel.value);
      if (varietySel.value !== "__latest__") params.set("variety", varietySel.value);
      if (typeSel.value && typeSel.value !== "__latest__") params.set("priceType", typeSel.value);
      const r = await request(`/trends?${params}`);
      points = (r.points || []).map((p) => ({ date: p.date, price: p.avg ?? p.price ?? p.value })).filter((p) => p.price);
      unit = r.unit || "";
      variety = r.variety || "";
      priceType = r.priceType || "retail";
    } catch {
      points = [];
      unit = "";
      variety = "";
      priceType = "";
    }
    const name = items.find((c) => c.id === id)?.name || id;
    const first = points[0]?.price, last = points.at(-1)?.price;
    const pct = first ? ((last - first) / first) * 100 : 0;
    if (!points.length) {
      chartBox.replaceChildren(el("p", { class: "small muted", text: "No verified price history is available for this commodity and measurement unit yet." }));
    } else {
      chartBox.replaceChildren(
      el("div", { class: "row row-between" }, [el("div", { class: "row" }, [itemVisual(id, { size: "sm", name }), el("div", {}, [el("h3", { text: name }), el("p", { class: `small ${pct >= 0 ? "text-up" : "text-down"}` }, [icon(pct >= 0 ? "arrow-trend-up" : "arrow-trend-down"), ` ${pct >= 0 ? "+" : ""}${pct.toFixed(1)}% over ${RANGES.find((r) => r[1] === days)[0]}`]), el("p", { class: "tiny muted", text: `${variety || "Standard"} · ${priceType} · per ${unit || "unit"}` })])]),
        shareButton(() => ({ title: `${name} price trend`, subtitle: `Last ${days} days · Yola · ${variety || "Standard"} · ${priceType} · per ${unit || "unit"}`, rows: points.filter((_, i) => i % Math.ceil(points.length / 8) === 0).map((p) => [p.date, formatNaira(p.price)]) }))]),
      lineChart(points, { label: name }),
      );
    }
    seasonBox.replaceChildren(...seasonalYear(id).map((s, m) => el("div", { class: `season-cell season-${s.trend}${m === new Date().getMonth() ? " is-now" : ""}`, title: s.text }, [el("strong", { text: MONTHS[m] }), icon(s.trend === "up" ? "arrow-up" : s.trend === "down" ? "arrow-down" : "minus")])));
  }
  sel.addEventListener("change", () => { id = sel.value; updateDimensions(); load(); });
  [unitSel, varietySel, typeSel].forEach((select) => select.addEventListener("change", load));
  mount.append(
    section("Price history", "chart-line", [el("div", { class: "grid grid-4" }, [sel, unitSel, varietySel, typeSel, ranges]), chartBox], { sub: "Tap or hover the chart to see each day's price. Each series uses a single matching unit, variety and price type." }),
    section("Seasonal pattern", "calendar-week", [seasonBox, el("p", { class: "tiny muted" }, [icon("circle-info"), " General guidance from typical Adamawa seasons (harvest, lean season, Ramadan, Sallah, Christmas, rains) — not a forecast. The gold box is this month."])]),
  );
  const query = new URLSearchParams(location.search);
  updateDimensions();
  if (query.has("unit")) unitSel.value = query.get("unit");
  if (query.has("variety")) varietySel.value = query.get("variety");
  if (query.has("priceType")) typeSel.value = query.get("priceType");
  load();
}
