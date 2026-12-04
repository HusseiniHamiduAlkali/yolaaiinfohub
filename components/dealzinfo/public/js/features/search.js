// Search everywhere (44): commodities, markets, businesses and currencies.
import { el, icon, itemIcon } from "./kit.js";
import { loadData } from "./data.js";
import { CURRENCIES, ITEMS } from "./catalog.js";

let index = [];

async function buildIndex() {
  const { data } = await loadData();
  const items = data.commodities?.length ? data.commodities : Object.entries(ITEMS).map(([id, v]) => ({ id, ...v }));
  index = [
    ...items.map((c) => ({ group: "Items", label: c.name, sub: c.category, href: `/dealzinfo/prices.html?commodity=${c.id}`, id: c.id, category: c.category })),
    ...(data.markets || []).map((m) => ({ group: "Markets", label: m.name, sub: m.area, href: `/dealzinfo/market.html?id=${m.id}`, ic: "store" })),
    ...(data.businesses || []).map((b) => ({ group: "Businesses", label: b.name, sub: `${b.category} · ${b.area}`, href: `/dealzinfo/business.html?id=${b.id}`, ic: "building" })),
    ...CURRENCIES.map((c) => ({ group: "Currencies", label: `${c.flag} ${c.code} — ${c.name}`, sub: c.country, href: `/dealzinfo/currency.html?add=${c.code}`, ic: "coins" })),
  ];
}

export function mountSearch() {
  const actions = document.querySelector(".header-actions");
  if (!actions || document.getElementById("dz-search-btn")) return;
  const btn = el("button", { id: "dz-search-btn", class: "icon-button", type: "button", "aria-label": "Search everything (press /)" }, [icon("magnifying-glass")]);
  actions.prepend(btn);

  const input = el("input", { type: "search", class: "input", placeholder: "Search rice, Jimeta market, pharmacy, USD…", "aria-label": "Search DealzInfo", autocomplete: "off" });
  const list = el("div", { class: "search-results", role: "listbox" });
  const dialog = el("div", { class: "search-overlay", hidden: true, role: "dialog", "aria-modal": "true", "aria-label": "Search" }, [
    el("div", { class: "search-panel card" }, [
      el("div", { class: "input-icon" }, [icon("magnifying-glass"), input]),
      list,
      el("p", { class: "tiny muted" }, ["Use ", el("kbd", { text: "↑" }), el("kbd", { text: "↓" }), " to move, ", el("kbd", { text: "Enter" }), " to open, ", el("kbd", { text: "Esc" }), " to close"]),
    ]),
  ]);
  document.body.append(dialog);

  let active = -1;
  let shown = [];
  const close = () => { dialog.hidden = true; btn.focus(); };
  const open = async () => {
    dialog.hidden = false; input.value = ""; render(""); input.focus();
    if (!index.length) { await buildIndex(); render(input.value); }
  };
  function render(q) {
    const term = q.trim().toLowerCase();
    shown = term ? index.filter((r) => `${r.label} ${r.sub}`.toLowerCase().includes(term)).slice(0, 24) : index.filter((r) => r.group === "Items").slice(0, 8);
    active = shown.length ? 0 : -1;
    list.replaceChildren();
    if (!shown.length) { list.append(el("p", { class: "small muted", text: term ? `No results for “${q}”` : "Loading…" })); return; }
    let group = "";
    shown.forEach((r, i) => {
      if (r.group !== group) { group = r.group; list.append(el("p", { class: "search-group", text: group })); }
      list.append(el("a", { class: `search-item${i === active ? " is-active" : ""}`, href: r.href, role: "option", "data-i": i, onclick: () => window.dzTrack?.("search", q) }, [
        r.id ? itemIcon(r.id, r.category) : el("span", { class: "item-icon" }, [icon(r.ic)]),
        el("span", {}, [el("strong", { text: r.label }), el("span", { class: "tiny muted block", text: r.sub || "" })]),
      ]));
    });
  }
  const highlight = () => list.querySelectorAll(".search-item").forEach((a) => a.classList.toggle("is-active", Number(a.dataset.i) === active));

  input.addEventListener("input", () => render(input.value));
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { active = Math.min(active + 1, shown.length - 1); highlight(); e.preventDefault(); }
    if (e.key === "ArrowUp") { active = Math.max(active - 1, 0); highlight(); e.preventDefault(); }
    if (e.key === "Enter" && shown[active]) { window.dzTrack?.("search", input.value); location.href = shown[active].href; }
  });
  dialog.addEventListener("click", (e) => { if (e.target === dialog) close(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !dialog.hidden) close();
    if (e.key === "/" && dialog.hidden && !/input|textarea|select/i.test(document.activeElement?.tagName)) { e.preventDefault(); open(); }
  });
  btn.addEventListener("click", open);
}
