// Fills [data-live] placeholders when the DealzInfo server is reachable.
// When it isn't, the static example content on each page stays visible.
import { api } from "./api.js";
import { formatNaira, formatSignedPercent } from "./shared/format.js";

const panels = [...document.querySelectorAll(".live-panel[data-live]")];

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

const renderers = {
  prices: (data) => data.quotes.slice(0, 6).map((q) =>
    item(`${q.commodity.name} · ${q.market.name}`, formatNaira(q.record.price), `${formatSignedPercent(q.change)} since last report`)),
  alerts: (data) => data.alerts.slice(0, 6).map((a) =>
    item(a.title || a.commodity?.name || "Market alert", a.change != null ? formatSignedPercent(a.change) : "Update", a.message || a.market?.name || "")),
  markets: (data) => data.markets.slice(0, 6).map((m) => item(m.area || m.lga || "Market", m.name, m.hours || m.openingHours || "")),
  businesses: (data) => data.businesses.slice(0, 6).map((b) => item(b.category || "Business", b.name, b.area || b.address || "")),
  stats: (data) => Object.entries(data.stats || {}).filter(([, v]) => typeof v === "number").slice(0, 4).map(([k, v]) =>
    item(k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase()), v.toLocaleString(), "Live figure")),
};

if (panels.length) {
  api.bootstrap().then((data) => {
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
