// Feature layer entry: runs on every page after shell.js.
import { el, icon, pageName } from "./kit.js";

const page = pageName();

/* --------------------- mount point for page features -------------------- */
function mountPoint() {
  const main = document.querySelector("main:not([hidden]) .wrap") || document.querySelector("main:not([hidden])");
  if (!main) return null;
  const mount = el("div", { id: "dz-feature", class: "stack-lg" });
  const first = main.querySelector(":scope > section");
  if (first) first.after(mount); else main.prepend(mount);
  return mount;
}

/* --------------------- mobile tables -> cards (38) ---------------------- */
export function labelTables(root = document) {
  root.querySelectorAll("table").forEach((table) => {
    const heads = [...table.querySelectorAll("thead th")].map((th) => th.textContent.trim());
    if (!heads.length) return;
    table.classList.add("table-cards");
    table.querySelectorAll("tbody tr").forEach((tr) => {
      [...tr.children].forEach((td, i) => { if (!td.dataset.label) td.dataset.label = heads[i] || ""; });
    });
  });
}

/* ----------------------------- offline (27) ----------------------------- */
function offlineBanner() {
  const bar = el("div", { class: "offline-bar", role: "status", hidden: true }, [icon("wifi"), " You're offline — showing your last saved data."]);
  document.body.prepend(bar);
  const sync = () => { bar.hidden = navigator.onLine; };
  addEventListener("online", sync);
  addEventListener("offline", sync);
  sync();
}

/* --------------------------- analytics (33) ----------------------------- */
function track(type, value) {
  try {
    const body = JSON.stringify({ type, page, value: value ? String(value).slice(0, 80) : undefined });
    const url = `${window.getApiBase?.() || window.API_BASE || location.origin}/api/dealz/track`;
    if (navigator.sendBeacon) navigator.sendBeacon(url, new Blob([body], { type: "application/json" }));
  } catch { /* ignore */ }
}
window.dzTrack = track;

/* --------------------------- footer links ------------------------------- */
function footerLinks() {
  const foot = document.querySelector(".site-footer .wrap");
  if (!foot || foot.querySelector("[data-tour]")) return;
  foot.append(el("p", { class: "small footer-tour" }, [
    el("button", { class: "link-button", type: "button", "data-tour": "", onclick: () => import("./tour.js").then((m) => m.startTour(true)) }, [icon("compass"), " Take the tour"]),
    " · ",
    el("a", { href: "/dealzinfo/admin-tools.html" }, [icon("user-shield"), " Admin tools"]),
  ]));
}

/* -------------------------------- start --------------------------------- */
offlineBanner();
labelTables();
new MutationObserver(() => labelTables()).observe(document.querySelector("main") || document.body, { childList: true, subtree: true });
footerLinks();
track("view");

import("./search.js").then((m) => m.mountSearch()).catch(console.error);
if (page !== "admin-tools") import("./tour.js").then((m) => m.startTour(false)).catch(console.error);

const PAGES = {
  index: "dashboard", prices: "prices", compare: "compare", trends: "trends", currency: "currency",
  calendar: "calendar", businesses: "businesses", business: "business", watchlist: "watchlist",
  submit: "submit", "admin-tools": "admin-tools", markets: "markets", market: "markets",
  map: "markets", history: "trends", alerts: "alerts",
};
let pageFeatureRequest = 0;

async function loadPageFeature(requestedPage = page) {
  const moduleName = PAGES[String(requestedPage || "index").toLowerCase()];
  const requestId = ++pageFeatureRequest;
  document.getElementById("dz-feature")?.remove();
  if (!moduleName) return;

  const mount = mountPoint();
  if (!mount) return;
  const loading = el("p", { class: "small muted", role: "status" }, [icon("spinner", "fas", "fa-spin"), " Loading this DealzInfo page…"]);
  mount.append(loading);

  try {
    const feature = await import(`./pages/${moduleName}.js`);
    if (requestId !== pageFeatureRequest || !mount.isConnected) return;
    await feature.default(mount);
    if (requestId === pageFeatureRequest && mount.isConnected) loading.remove();
  } catch (error) {
    console.error(`Failed to load DealzInfo page "${requestedPage}":`, error);
    if (requestId === pageFeatureRequest && mount.isConnected) {
      mount.replaceChildren(el("div", { class: "notice notice-error", role: "alert" }, [
        icon("triangle-exclamation"),
        " Part of this page couldn't load. ",
        el("button", {
          class: "button button-outline button-sm",
          type: "button",
          onclick: () => loadPageFeature(requestedPage),
        }, [icon("rotate-right"), " Try again"]),
      ]));
    }
  }
}

window.addEventListener("dealzinfo:pagechange", (event) => {
  loadPageFeature(event.detail?.page);
});
loadPageFeature(page);
