// Business directory: verified badges + filter (18), ratings (17), open now (19), save (22).
import { el, emptyBox, icon, section, skeletonGrid, stars } from "../kit.js";
import { loadData, request } from "../data.js";
import { openStatus } from "../catalog.js";
import { isWatched, toggleWatch } from "../../local.js";

export function verifiedBadge(b) {
  return b.verified
    ? el("span", { class: "badge badge-gold", title: "Contact and location checked by DealzInfo" }, [icon("circle-check"), " Verified"])
    : el("span", { class: "badge badge-muted", title: "Not yet checked by DealzInfo" }, [icon("circle-question"), " Unverified"]);
}

export function saveButton(kind, id, name) {
  const b = el("button", { class: "icon-button save-btn", type: "button" });
  const paint = () => { const on = isWatched(kind, id); b.setAttribute("aria-pressed", String(on)); b.setAttribute("aria-label", on ? `Remove ${name} from saved places` : `Save ${name}`); b.replaceChildren(icon("heart", on ? "fas" : "far")); };
  b.onclick = () => { toggleWatch(kind, id); paint(); };
  paint();
  return b;
}

export function contactRow(b) {
  const digits = (b.whatsapp || b.phone || "").replace(/[^\d]/g, "");
  return el("div", { class: "chip-row" }, [
    b.phone && el("a", { class: "button button-outline button-sm", href: `tel:${b.phone}` }, [icon("phone"), " Call"]),
    digits && el("a", { class: "button button-outline button-sm", href: `https://wa.me/${digits}`, target: "_blank", rel: "noopener" }, [icon("whatsapp", "fab"), " WhatsApp"]),
    b.lat && el("a", { class: "button button-outline button-sm", href: `https://www.google.com/maps/dir/?api=1&destination=${b.lat},${b.lng}`, target: "_blank", rel: "noopener" }, [icon("diamond-turn-right"), " Directions"]),
  ]);
}

export default async function businesses(mount) {
  const grid = skeletonGrid(6);
  const verifiedOnly = el("input", { type: "checkbox" });
  const openOnly = el("input", { type: "checkbox" });
  const q = el("input", { type: "search", class: "input", placeholder: "Search businesses…", "aria-label": "Search businesses" });
  mount.append(section("Live directory", "building", [
    el("div", { class: "row" }, [el("div", { class: "input-icon grow" }, [icon("magnifying-glass"), q]),
      el("label", { class: "check" }, [verifiedOnly, " ", icon("circle-check"), " Verified only"]),
      el("label", { class: "check" }, [openOnly, " ", icon("door-open"), " Open now"])]),
    grid,
  ], { sub: "Ratings, opening hours and contacts. Tap the heart to save a place." }));

  const { data } = await loadData();
  let ratings = {};
  try { ratings = (await request("/reviews/summary")).summary || {}; } catch { /* offline */ }
  const list = data.businesses || [];

  function render() {
    const term = q.value.trim().toLowerCase();
    const rows = list.filter((b) => (!verifiedOnly.checked || b.verified) && (!openOnly.checked || openStatus(b.hours).open) && (!term || `${b.name} ${b.category} ${b.area}`.toLowerCase().includes(term)));
    grid.removeAttribute("aria-hidden");
    grid.replaceChildren(...(rows.length ? rows.map((b) => {
      const st = openStatus(b.hours);
      const r = ratings[b.id];
      return el("article", { class: "card card-interactive stack-sm" }, [
        el("div", { class: "card-head" }, [el("h3", {}, [el("a", { href: `/dealzinfo/business.html?id=${b.id}`, text: b.name })]), saveButton("businesses", b.id, b.name)]),
        el("p", { class: "tiny muted" }, [icon("tag"), ` ${b.category} · `, icon("location-dot"), ` ${b.area}`]),
        el("div", { class: "chip-row" }, [verifiedBadge(b), st.open !== null && el("span", { class: `badge ${st.open ? "badge-down" : "badge-warn"}` }, [icon("clock"), ` ${st.text}`])]),
        r ? el("p", { class: "small" }, [stars(r.avg), ` ${r.avg.toFixed(1)} (${r.count})`]) : el("p", { class: "tiny muted", text: "No reviews yet" }),
        contactRow(b),
      ]);
    }) : [emptyBox("No businesses match", "Clear a filter or list your own business.", { href: "/dealzinfo/submit.html", label: "List a business" })]));
  }
  [q, verifiedOnly, openOnly].forEach((x) => x.addEventListener("input", render));
  render();
}
