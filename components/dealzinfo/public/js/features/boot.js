// Feature layer entry: runs on every page after shell.js.
import { el, icon, pageName } from "./kit.js";

const page = pageName();

/* --------------------- mount point for page features -------------------- */
function mountPoint() {
  const main = document.querySelector("main:not([hidden]) .wrap") || document.querySelector("main:not([hidden])");
  if (!main) return null;
  let mount = document.getElementById("dz-feature");
  if (!mount) {
    mount = el("div", { id: "dz-feature", class: "stack-lg" });
    const first = main.querySelector(":scope > section");
    if (first) first.after(mount); else main.prepend(mount);
  }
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
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("/dealzinfo/sw.js", { scope: "/dealzinfo/" }).catch(() => {});
  }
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
const mod = PAGES[page];
if (mod) {
  const mount = mountPoint();
  if (mount) import(`./pages/${mod}.js`).then((m) => m.default(mount)).catch((e) => {
    console.error(e);
    mount.append(el("div", { class: "notice notice-error" }, [icon("triangle-exclamation"), " Part of this page couldn't load. ", el("button", { class: "button button-outline button-sm", type: "button", onclick: () => location.reload() }, [icon("rotate-right"), " Try again"])]));
  });
}
