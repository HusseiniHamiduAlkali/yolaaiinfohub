// Markets list/detail: open-today chips (6), save hearts (22), route actions (19).
import { el, icon, section } from "../kit.js";
import { loadData, request, SAMPLE_MARKETS } from "../data.js";
import { DAY_NAMES, MARKET_DAYS, openStatus } from "../catalog.js";
import { saveButton } from "./businesses.js";

export default async function markets(mount) {
  const { data } = await loadData();
  let schedule = MARKET_DAYS;
  try { schedule = { ...MARKET_DAYS, ...((await request("/calendar")).days || {}) }; } catch { /* sample */ }
  const only = new URLSearchParams(location.search).get("id");
  const list = (data.markets?.length ? data.markets : SAMPLE_MARKETS).filter((m) => !only || m.id === only);
  const dir = (m, mode) => `https://www.google.com/maps/dir/?api=1&destination=${m.lat},${m.lng}&travelmode=${mode}`;
  mount.append(section(only ? "Today at this market" : "Covered markets", "store", el("div", { class: "grid grid-3" }, list.map((m) => {
    const hasCoordinates = Number.isFinite(m.lat) && Number.isFinite(m.lng);
    const h = schedule[m.id];
    const st = openStatus(h);
    const hasSchedule = Array.isArray(h?.days);
    const today = hasSchedule && h.days.includes(new Date().getDay());
    return el("article", { class: "card stack-sm" }, [
      el("div", { class: "card-head" }, [el("h3", {}, [el("a", { href: `components/dealzinfo/market.html?id=${m.id}`, text: m.name })]), saveButton("markets", m.id, m.name)]),
      el("p", { class: "tiny muted" }, [icon("location-dot"), ` ${m.area || ""}`]),
      el("div", { class: "chip-row" }, [
        el("span", { class: `badge ${!hasSchedule ? "badge-muted" : today ? "badge-down" : "badge-muted"}` }, [icon(!hasSchedule ? "circle-info" : today ? "calendar-check" : "calendar-xmark"), !hasSchedule ? " Schedule unconfirmed" : today ? " Open today" : " Not open today"]),
        st.open !== null && el("span", { class: `badge ${st.open ? "badge-down" : "badge-warn"}` }, [icon(st.open ? "door-open" : "door-closed"), ` ${st.label}`]),
        st.detail && el("span", { class: "tiny muted", text: st.detail }),
        h?.bigDay != null && el("span", { class: "badge badge-gold" }, [icon("star"), ` Big day ${DAY_NAMES[h.bigDay]}`]),
      ]),
      el("div", { class: "chip-row" }, [
        hasCoordinates && el("a", { class: "button button-outline button-sm", href: dir(m, "driving"), target: "_blank", rel: "noopener" }, [icon("car"), " Drive"]),
        hasCoordinates && el("a", { class: "button button-outline button-sm", href: dir(m, "two-wheeler"), target: "_blank", rel: "noopener" }, [icon("motorcycle"), " Okada"]),
        hasCoordinates && el("a", { class: "button button-outline button-sm", href: dir(m, "walking"), target: "_blank", rel: "noopener" }, [icon("person-walking"), " Walk"]),
        el("a", { class: "button button-outline button-sm", href: "/dealzinfo/calendar.html" }, [icon("calendar-days"), " Calendar"]),
      ]),
      !hasCoordinates && el("p", { class: "tiny muted" }, [icon("circle-info"), " Map directions are unavailable until coordinates are recorded."]),
    ]);
  }))));
}
