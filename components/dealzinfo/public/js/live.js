// Fills [data-live] placeholders when the DealzInfo server is reachable.
// When it isn't, the static example content on each page stays visible.
import { api } from "./api.js";
import { formatNaira, formatSignedPercent } from "./shared/format.js";

const panels = [...document.querySelectorAll(".live-panel[data-live]")];
const REMOVED_MARKET_IDS = new Set([
  "mkt-yola-main",
  "mkt-jimeta",
  "mkt-kasuwan-tike",
  "mkt-mubi-road",
  "mkt-ngurore",
  "mkt-numan",
]);

function cleanData(data) {
  return {
    ...data,
    markets: (data.markets || []).filter((market) => !REMOVED_MARKET_IDS.has(market.id)),
    quotes: (data.quotes || []).filter((quote) => !REMOVED_MARKET_IDS.has(quote.market?.id)),
  };
}

function setState(panel, state, text) {
  panel.dataset.state = state;
  const status = panel.querySelector(".live-status");
  if (status) status.textContent = text;
}

function item(title, value, note) {
  const box = document.createElement("div");
  box.className = "live-item price-updated";
  const t = document.createElement("span"); t.className = "small muted"; t.textContent = title;
  const v = document.createElement("strong"); v.textContent = value;
  const n = document.createElement("span"); n.className = "tiny muted"; n.textContent = note;
  box.append(t, v, n);
  return box;
}

function statCard(title, value, note) {
  const box = document.createElement("article");
  box.className = "card stat";
  const label = document.createElement("p");
  label.className = "label";
  label.textContent = title;
  const amount = document.createElement("p");
  amount.className = "value";
  amount.textContent = value;
  const detail = document.createElement("p");
  detail.className = "tiny muted";
  detail.textContent = note;
  box.append(label, amount, detail);
  return box;
}

function marketCard(market) {
  const box = document.createElement("article");
  box.className = "card stack-sm";
  const title = document.createElement("h3");
  const link = document.createElement("a");
  link.href = `/dealzinfo/markets.html?id=${encodeURIComponent(market.id)}`;
  link.textContent = market.name;
  title.append(link);
  const area = document.createElement("p");
  area.className = "tiny muted";
  area.textContent = market.area || market.lga || "Adamawa State";
  box.append(title, area);
  return box;
}

const renderers = {
  prices: (data) => data.quotes.slice(0, 6).map((q) =>
    item(`${q.commodity.name} · ${q.market.name}`, formatNaira(q.record.price), `${formatSignedPercent(q.change)} since last report`)),
  alerts: (data) => data.alerts.slice(0, 6).map((a) =>
    item(a.title || a.commodity?.name || "Market alert", a.change != null ? formatSignedPercent(a.change) : "Update", a.message || a.market?.name || "")),
  markets: (data) => data.markets.slice(0, 6).map(marketCard),
  businesses: (data) => data.businesses.slice(0, 6).map((b) => item(b.category || "Business", b.name, b.area || b.address || "")),
  stats: (data) => [
    statCard("Markets covered", (data.markets || []).length.toLocaleString(), "Live directory count"),
    statCard("Commodities tracked", (data.commodities || []).length.toLocaleString(), "Catalogued commodities"),
    statCard("Verified prices", (data.quotes || []).length.toLocaleString(), "Current approved reports"),
    statCard("Local listings", (data.businesses || []).length.toLocaleString(), "Approved businesses"),
  ],
};

if (panels.length) {
  api.bootstrap().then((rawData) => {
    const data = cleanData(rawData);
    for (const panel of panels) {
      const slot = panel.querySelector(".live-slot");
      const items = (renderers[panel.dataset.live] || renderers.prices)(data);
      if (!items.length) { setState(panel, "offline", "No live entries yet — showing examples"); slot?.replaceChildren(); continue; }
      slot?.replaceChildren(...items);
      setState(panel, "online", "Live data connected");
    }
  }).catch(() => {
    for (const panel of panels) {
      setState(panel, "offline", "Offline — showing example content");
      const slot = panel.querySelector(".live-slot");
      const fallback = panel.querySelector("template");
      if (slot) slot.replaceChildren(fallback ? fallback.content.cloneNode(true) : "");
    }
  });
}
