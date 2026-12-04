// Compare: shopping basket + transport-aware best market (9) + share (28).
import { api } from "../../api.js";
import { el, formatNaira, icon, itemIcon, section, sourceNotice, toast } from "../kit.js";
import { loadData, request } from "../data.js";
import { AREAS, DEFAULT_FARES } from "../catalog.js";
import { haversineKm } from "../../shared/analytics.js";
import { shareButton } from "../share.js";

const KEY = "dealzinfo.basket.v1";
const readBasket = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const saveBasket = (b) => { try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { /* ignore */ } };

/** Exported for testing: rank markets by goods + return-trip fare. */
export function rankMarkets(quotes, basket, area, perKm) {
  const comparable = new Map();
  for (const item of basket) {
    const groups = new Map();
    quotes.filter((quote) => quote.commodity.id === item.id).forEach((quote) => {
      const dimension = [quote.record.unit || "", String(quote.record.variety || "").trim().toLocaleLowerCase("en"), quote.priceType || quote.record.priceType || "retail"].join("|");
      if (!groups.has(dimension)) groups.set(dimension, new Map());
      const byMarket = groups.get(dimension);
      const previous = byMarket.get(quote.market.id);
      if (!previous || new Date(quote.record.date) > new Date(previous.record.date)) byMarket.set(quote.market.id, quote);
    });
    const chosen = [...groups.values()].sort((a, b) => {
      if (b.size !== a.size) return b.size - a.size;
      const latest = (group) => Math.max(...[...group.values()].map((quote) => new Date(quote.record.date).getTime()));
      return latest(b) - latest(a);
    })[0];
    comparable.set(item.id, chosen ? [...chosen.values()] : []);
  }
  const markets = [...new Map(quotes.map((q) => [q.market.id, q.market])).values()];
  return markets.map((m) => {
    let goods = 0, missing = 0;
    for (const b of basket) {
      const q = comparable.get(b.id)?.find((x) => x.market.id === m.id);
      if (q) goods += q.record.price * b.qty; else missing++;
    }
    const km = m.lat ? haversineKm(area, m) : 5;
    const fare = Math.round((km * perKm * 2) / 50) * 50;
    return { m, goods, fare, total: goods + fare, km, missing };
  }).filter((r) => r.goods > 0).sort((a, b) => a.missing - b.missing || a.total - b.total);
}

export default async function compare(mount) {
  const result = await loadData();
  const notice = sourceNotice(result);
  if (notice) mount.append(notice);
  const quotes = result.data.quotes || [];
  const currentVerifiedQuotes = quotes.filter((quote) =>
    quote.record.status === "VERIFIED" &&
    quote.staleDays >= 0 &&
    quote.staleDays <= 30 &&
    quote.market.catalogueManaged !== false);
  const items = [...new Map(quotes.map((q) => [q.commodity.id, q.commodity])).values()].sort((a, b) => a.name.localeCompare(b.name));
  const catalogueItems = result.data.commodities || items;
  let fares = DEFAULT_FARES;
  try { const s = await request("/settings/public"); if (s?.farePerKm) fares = { ...fares, ...s.farePerKm }; } catch { /* sample */ }

  let basket = readBasket();
  if (!basket.length) basket = ["cmd-rice", "cmd-beans", "cmd-tomato", "cmd-onion"].filter((id) => items.some((c) => c.id === id)).map((id) => ({ id, qty: 1 }));

  const itemSel = el("select", { class: "input", "aria-label": "Item to add" }, items.map((c) => el("option", { value: c.id, text: c.name })));
  const qty = el("input", { class: "input", type: "number", min: "1", value: "1", "aria-label": "Quantity", style: "max-width:6rem" });
  const areaSel = el("select", { class: "input", "aria-label": "Where you are coming from" }, AREAS.map((a) => el("option", { value: a.id, text: a.name })));
  const modeSel = el("select", { class: "input", "aria-label": "How you travel" }, [["keke", "Keke (tricycle)"], ["okada", "Okada (motorbike)"], ["taxi", "Taxi"], ["walking", "Walking"]].map(([v, t]) => el("option", { value: v, text: t })));
  const list = el("div", { class: "stack-sm" });
  const results = el("div", { class: "grid grid-3" });
  let lastRows = [];

  function render() {
    saveBasket(basket);
    list.replaceChildren(...(basket.length ? basket.map((b, i) => {
      const c = items.find((x) => x.id === b.id);
      return el("div", { class: "basket-row" }, [itemIcon(b.id, c?.category), el("span", { class: "grow", text: `${c?.name || b.id} × ${b.qty}` }),
        el("button", { class: "icon-button", type: "button", "aria-label": `Remove ${c?.name}`, onclick: () => { basket.splice(i, 1); render(); } }, [icon("trash-can")])]);
    }) : [el("p", { class: "small muted", text: "Your basket is empty — add items above." })]));

    const area = AREAS.find((a) => a.id === areaSel.value);
    lastRows = rankMarkets(currentVerifiedQuotes, basket, area, fares[modeSel.value] ?? 0);
    results.replaceChildren(...(lastRows.length ? lastRows.map((r, i) => el("article", { class: `card basket-result${i === 0 ? " is-best" : ""}` }, [
      el("div", { class: "card-head" }, [el("h3", {}, [icon(i === 0 ? "trophy" : "store"), ` ${r.m.name}`]), i === 0 && el("span", { class: "badge badge-gold", text: "Best total" })]),
      el("dl", { class: "kv" }, [
        el("dt", { text: "Goods" }), el("dd", { text: formatNaira(r.goods) }),
        el("dt", { text: `Transport (${r.km.toFixed(1)} km, return)` }), el("dd", { text: r.fare ? `≈ ${formatNaira(r.fare)}` : "Free" }),
        el("dt", { class: "strong", text: "Total" }), el("dd", { class: "price", text: formatNaira(r.total) }),
      ]),
      r.missing > 0 && el("p", { class: "badge badge-warn" }, [icon("circle-exclamation"), ` ${r.missing} item(s) not sold here`]),
      el("a", { class: "button button-outline button-sm", href: `https://www.google.com/maps/dir/?api=1&destination=${r.m.lat},${r.m.lng}`, target: "_blank", rel: "noopener" }, [icon("diamond-turn-right"), " Directions"]),
    ])) : [el("p", { class: "notice", text: "No recent verified market prices are available for this basket yet." })]));
  }

  const addBtn = el("button", { class: "button button-gold", type: "button", onclick: () => {
    const n = Math.max(1, Number(qty.value) || 1);
    const ex = basket.find((b) => b.id === itemSel.value);
    if (ex) ex.qty += n; else basket.push({ id: itemSel.value, qty: n });
    toast("Added to basket"); render();
  } }, [icon("plus"), " Add"]);
  [areaSel, modeSel].forEach((s) => s.addEventListener("change", render));

  mount.append(section("Shopping basket comparison", "cart-shopping", [
    el("div", { class: "card stack" }, [
      el("div", { class: "row" }, [itemSel, qty, addBtn]), list,
      el("div", { class: "row" }, [el("label", { class: "stack-sm grow" }, [el("span", { class: "small strong" }, [icon("location-dot"), " I'm coming from"]), areaSel]), el("label", { class: "stack-sm grow" }, [el("span", { class: "small strong" }, [icon("motorcycle"), " I travel by"]), modeSel])]),
      el("p", { class: "tiny muted" }, [icon("circle-info"), " Fares are estimates per km and may differ from what riders charge."]),
      el("div", {}, [shareButton(() => ({ title: "Best market for my basket", subtitle: `${basket.length} items · from ${AREAS.find((a) => a.id === areaSel.value).name}`, rows: lastRows.slice(0, 6).map((r) => [r.m.name, formatNaira(r.total), `goods ${formatNaira(r.goods)} + fare ${formatNaira(r.fare)}`]) }))]),
    ]),
    results,
  ], { id: "basket", sub: "Add what you need and see which market is cheapest once transport is included." }));
  render();

  if (catalogueItems.length) {
    const itemCompare = el("select", { class: "input", "aria-label": "Commodity to compare" });
    const unitCompare = el("select", { class: "input", "aria-label": "Measurement unit to compare" });
    const varietyCompare = el("select", { class: "input", "aria-label": "Commodity variety to compare" });
    const typeCompare = el("select", { class: "input", "aria-label": "Price type to compare" });
    const comparison = el("div", { class: "stack" });
    itemCompare.replaceChildren(...catalogueItems.map((commodity) => el("option", { value: commodity.id, text: commodity.name })));

    function updateDimensions() {
      const commodity = catalogueItems.find((item) => item.id === itemCompare.value);
      const itemQuotes = quotes.filter((quote) => quote.commodity.id === itemCompare.value);
      const units = [...new Set([...(commodity?.units || []), ...itemQuotes.map((quote) => quote.record.unit).filter(Boolean)])];
      const varieties = [...new Set([...(commodity?.variants || []), ...itemQuotes.map((quote) => quote.record.variety).filter(Boolean)])];
      unitCompare.replaceChildren(
        el("option", { value: "__latest__", text: "Most recent quote's unit" }),
        ...units.map((unit) => el("option", { value: unit, text: unit })),
      );
      varietyCompare.replaceChildren(
        el("option", { value: "__latest__", text: "Most recent quote's variety" }),
        el("option", { value: "", text: "Standard / no variety" }),
        ...varieties.map((variety) => el("option", { value: variety, text: variety })),
      );
      typeCompare.replaceChildren(
        el("option", { value: "__latest__", text: "Most recent quote's price type" }),
        el("option", { value: "retail", text: "Retail" }),
        el("option", { value: "wholesale", text: "Wholesale" }),
      );
      loadComparison();
    }

    async function loadComparison() {
      comparison.replaceChildren(el("p", { class: "small muted", text: "Loading comparable prices…" }));
      const params = {};
      if (unitCompare.value && unitCompare.value !== "__latest__") params.unit = unitCompare.value;
      if (varietyCompare.value !== "__latest__") params.variety = varietyCompare.value;
      if (typeCompare.value && typeCompare.value !== "__latest__") params.priceType = typeCompare.value;
      try {
        const data = await api.compare(itemCompare.value, params);
        const heading = el("p", { class: "small muted", text: `${data.variety || "Standard"} · ${data.priceType} · per ${data.unit} · verified within ${data.maxAgeDays} days` });
        const rows = el("div", { class: "grid grid-3" }, data.rows.map((row) => el("article", { class: "card stack-sm" }, [
          el("h3", { text: row.market.name }),
          el("p", { class: "price", text: `${formatNaira(row.record.price)} / ${row.record.unit}` }),
          el("p", { class: "tiny muted", text: row.record.date ? new Date(row.record.date).toLocaleDateString() : "" }),
        ])));
        comparison.replaceChildren(heading, rows);
      } catch (error) {
        comparison.replaceChildren(el("p", { class: "notice", text: error.message || "No recent verified prices use these comparison details." }));
      }
    }

    itemCompare.addEventListener("change", updateDimensions);
    [unitCompare, varietyCompare, typeCompare].forEach((select) => select.addEventListener("change", loadComparison));
    mount.append(section("Compare the same item across markets", "scale-balanced", [
      el("p", { class: "small muted", text: "Only recent verified records with matching units, varieties and retail/wholesale type are compared." }),
      el("div", { class: "grid grid-4" }, [itemCompare, unitCompare, varietyCompare, typeCompare]),
      comparison,
    ], { sub: "Keep product and measurement details consistent for a fair comparison." }));
    updateDimensions();
  }
}
