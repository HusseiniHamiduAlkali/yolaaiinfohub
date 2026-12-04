// Market-day calendar (6).
import { el, icon, section } from "../kit.js";
import { loadData, request } from "../data.js";
import { DAY_NAMES, MARKET_DAYS, openStatus } from "../catalog.js";

export default async function calendar(mount) {
  const { data } = await loadData();
  let schedule = MARKET_DAYS, events = [];
  try { const r = await request("/calendar"); schedule = { ...MARKET_DAYS, ...(r.days || {}) }; events = r.events || []; } catch { /* sample */ }
  const today = new Date().getDay();
  const markets = data.markets || [];

  const week = el("div", { class: "table-scroll" }, [el("table", { class: "table week-table" }, [
    el("thead", {}, [el("tr", {}, [el("th", { text: "Market" }), ...DAY_NAMES.map((d, i) => el("th", { class: i === today ? "is-today" : "", text: d.slice(0, 3) })), el("th", { text: "Now" })])]),
    el("tbody", {}, markets.map((m) => {
      const h = schedule[m.id];
      const st = openStatus(h);
      return el("tr", {}, [
        el("td", {}, [el("a", { href: `/dealzinfo/market.html?id=${m.id}`, text: m.name })]),
        ...DAY_NAMES.map((d, i) => el("td", { "data-label": d, class: i === today ? "is-today" : "" }, [h?.days?.includes(i) ? el("span", { class: `day-dot${h.bigDay === i ? " is-big" : ""}`, title: h.bigDay === i ? "Big market day" : "Open" }, [icon(h.bigDay === i ? "star" : "check")]) : el("span", { class: "muted", text: "–" })])),
        el("td", {}, [el("span", { class: `badge ${st.open ? "badge-down" : "badge-warn"}` }, [icon(st.open ? "door-open" : "door-closed"), ` ${st.text}`])]),
      ]);
    })),
  ])]);

  const cards = el("div", { class: "grid grid-3" }, markets.map((m) => {
    const h = schedule[m.id] || {};
    return el("article", { class: "card stack-sm" }, [
      el("h3", {}, [icon("store"), ` ${m.name}`]),
      el("p", { class: "small" }, [icon("clock"), ` ${h.open || "?"} – ${h.close || "?"} · ${(h.days || []).map((d) => DAY_NAMES[d].slice(0, 3)).join(", ")}`]),
      el("p", { class: "small" }, [icon("users"), ` Busiest: ${h.busy || "Not known"}`]),
      h.bigDay != null && el("p", { class: "small" }, [icon("star", "fas", "gold-text"), ` Big day: ${DAY_NAMES[h.bigDay]}`]),
    ]);
  }));

  const todayIso = new Date().toISOString().slice(0, 10);
  const upcoming = events.filter((e) => e.date >= todayIso).sort((a, b) => a.date.localeCompare(b.date));
  mount.append(
    section("This week", "calendar-week", [week, el("p", { class: "tiny muted" }, [icon("star"), " big market day   ", icon("check"), " open"])]),
    section("Opening hours & busy times", "clock", cards),
    section("Special events", "champagne-glasses", upcoming.length ? el("div", { class: "stack-sm" }, upcoming.map((e) => el("div", { class: "card row" }, [el("span", { class: "date-pill", text: new Date(e.date).toLocaleDateString(undefined, { day: "numeric", month: "short" }) }), el("div", {}, [el("strong", { text: e.title }), el("p", { class: "tiny muted", text: e.note || "" })])]))) : el("p", { class: "small muted", text: "No special events announced yet." })),
  );
}
