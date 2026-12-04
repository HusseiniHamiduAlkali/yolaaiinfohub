// Saved places (22) on the Watchlist page.
import { el, emptyBox, icon, section } from "../kit.js";
import { loadData } from "../data.js";
import { MARKET_DAYS, openStatus } from "../catalog.js";
import { getWatchlist, toggleWatch } from "../../local.js";
import { contactRow } from "./businesses.js";
import { quoteCard } from "./prices.js";

export default async function watchlist(mount) {
  const { data } = await loadData();
  const box = el("div", { class: "grid grid-3" });
  const pricesBox = el("div", { class: "grid grid-3" });
  function render() {
    const w = getWatchlist();
    const places = [
      ...(data.markets || []).filter((m) => w.markets.includes(m.id)).map((m) => ({ kind: "markets", id: m.id, name: m.name, sub: m.area, href: `/dealzinfo/market.html?id=${m.id}`, ic: "store", hours: m.hours || MARKET_DAYS[m.id], lat: m.lat, lng: m.lng, phone: m.phone })),
      ...(data.businesses || []).filter((b) => w.businesses.includes(b.id)).map((b) => ({ kind: "businesses", id: b.id, name: b.name, sub: `${b.category} · ${b.area}`, href: `/dealzinfo/business.html?id=${b.id}`, ic: "building", hours: b.hours, phone: b.phone, whatsapp: b.whatsapp, lat: b.lat, lng: b.lng })),
    ];
    box.replaceChildren(...(places.length ? places.map((p) => {
      const st = openStatus(p.hours);
      return el("article", { class: "card stack-sm" }, [
        el("div", { class: "card-head" }, [el("h3", {}, [icon(p.ic), " ", el("a", { href: p.href, text: p.name })]), el("button", { class: "icon-button", type: "button", "aria-label": `Remove ${p.name}`, onclick: () => { toggleWatch(p.kind, p.id); render(); } }, [icon("heart-crack")])]),
        el("p", { class: "tiny muted", text: p.sub }),
        st.open !== null && el("span", { class: `badge ${st.open ? "badge-down" : "badge-warn"}` }, [icon("clock"), ` ${st.text}`]),
        contactRow(p),
      ]);
    }) : [emptyBox("No saved places yet", "Tap the heart on any market or business to save it here.", { href: "/dealzinfo/businesses.html", label: "Browse businesses" })]));
    const pairs = (data.quotes || []).filter((q) => w.pairs.includes(`${q.commodity.id}:${q.market.id}`));
    pricesBox.replaceChildren(...(pairs.length ? pairs.map(quoteCard) : [emptyBox("Not following any prices", "Tap Follow on a price card.", { href: "/dealzinfo/prices.html", label: "See prices" })]));
  }
  mount.append(section("Saved places", "heart", box), section("Prices you follow", "star", pricesBox));
  render();
}
