// Market-day calendar (6).
import { el, icon, section } from "../kit.js";
import { loadData, request, SAMPLE_MARKETS } from "../data.js";
import { DAY_NAMES, MARKET_DAYS, openStatus } from "../catalog.js";

export default async function calendar(mount) {
  const { data } = await loadData();
  let schedule = MARKET_DAYS, events = [];
  try { const r = await request("/calendar"); schedule = { ...MARKET_DAYS, ...(r.days || {}) }; events = r.events || []; } catch { /* sample */ }
  const today = new Date().getDay();
  const markets = data.markets?.length ? data.markets : SAMPLE_MARKETS;

  const cards = el("div", { class: "market-schedule-grid" }, markets.map((m) => {
    const h = schedule[m.id] || {};
    const hasSchedule = Array.isArray(h.days);
    const status = openStatus(h);
    const statusClass = status.open === true ? "is-open" : status.open === false ? "is-closed" : "is-unavailable";
    return el("article", { class: `card market-schedule-card ${statusClass}` }, [
      el("div", { class: "market-schedule-heading" }, [
        el("div", {}, [
          el("h3", {}, [icon("store"), ` ${m.name}`]),
          el("p", { class: "tiny muted", text: m.area || "Yola and Adamawa" }),
        ]),
        el("div", { class: "market-status" }, [
          el("span", { class: `badge ${status.open ? "badge-down" : status.open === false ? "badge-warn" : "badge-flat"}` }, [
            icon(status.open ? "door-open" : "door-closed"),
            ` ${status.label}`,
          ]),
          status.detail && el("span", { class: "market-status-detail tiny muted", text: status.detail }),
        ]),
      ]),
      hasSchedule && el("div", {
        class: "market-week-grid",
        role: "list",
        "aria-label": `Weekly schedule for ${m.name}`,
      }, DAY_NAMES.map((day, index) => {
        const isOpen = h.days?.includes(index);
        const isMainDay = h.bigDay === index;
        const description = isMainDay ? "main market day" : isOpen ? "open" : "closed";
        return el("span", {
          class: `market-week-day${isOpen ? " is-open" : ""}${isMainDay ? " is-main-day" : ""}${index === today ? " is-today" : ""}`,
          role: "listitem",
          "aria-label": `${day}: ${description}`,
          title: `${day}: ${description}`,
        }, [
          el("span", { class: "market-week-day-name", text: day.slice(0, 3) }),
          el("span", { class: "market-week-day-mark", "aria-hidden": "true" }, [icon(isMainDay ? "star" : isOpen ? "check" : "minus")]),
        ]);
      })),
      !hasSchedule && el("p", { class: "tiny muted", text: "Weekly market days have not been confirmed." }),
      el("div", { class: "market-schedule-details" }, [
        el("p", { class: "small" }, [icon("clock"), ` Hours: ${h.open || "?"}–${h.close || "?"}`]),
        el("p", { class: "small" }, [icon("users"), ` Busy: ${h.busy || "Not known"}`]),
        h.bigDay != null && el("p", { class: "small market-main-day" }, [
          icon("star"),
          ` Main market day: ${DAY_NAMES[h.bigDay]}`,
        ]),
      ]),
      el("a", {
        class: "button button-outline button-sm market-schedule-link dealz-button",
        href: `/dealzinfo/market.html?id=${m.id}`,
      }, [icon("arrow-up-right-from-square"), " Market details"]),
    ]);
  }));

  const todayIso = new Date().toISOString().slice(0, 10);
  const upcoming = events.filter((e) => e.date >= todayIso).sort((a, b) => a.date.localeCompare(b.date));
  mount.append(
    section("Weekly market schedule", "calendar-week", [
      cards,
      el("p", { class: "tiny muted market-schedule-legend" }, [
        icon("star"),
        " Main market day   ",
        icon("check"),
        " Open   ",
        icon("minus"),
        " Closed   ·   outlined day is today",
      ]),
    ], { sub: "Weekly opening patterns and example peak trading days for the covered markets." }),
    section("Special events", "champagne-glasses", upcoming.length ? el("div", { class: "stack-sm" }, upcoming.map((e) => el("div", { class: "card row" }, [el("span", { class: "date-pill", text: new Date(e.date).toLocaleDateString(undefined, { day: "numeric", month: "short" }) }), el("div", {}, [el("strong", { text: e.title }), el("p", { class: "tiny muted", text: e.note || "" })])]))) : el("p", { class: "small muted", text: "No special events announced yet." })),
  );
}
