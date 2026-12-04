// Onboarding guide (43): 5 steps, shown once, reopen from the footer.
import { el, icon } from "./kit.js";

const KEY = "dealzinfo.tour.done";
const STEPS = [
  { ic: "basket-shopping", title: "Check prices", text: "See today's prices for rice, beans, tomatoes and more, with photos and how reliable each price is.", href: "/dealzinfo/prices.html" },
  { ic: "scale-balanced", title: "Compare markets", text: "Add your shopping list and see which market is cheapest — including the transport fare.", href: "/dealzinfo/compare.html" },
  { ic: "bell", title: "Set alerts", text: "Follow the items you buy often and get told when prices move.", href: "/dealzinfo/alerts.html" },
  { ic: "map-location-dot", title: "Find markets", text: "See markets and shops on the map, their opening days, and get directions.", href: "/dealzinfo/map.html" },
  { ic: "paper-plane", title: "Share what you see", text: "Report a price (with a photo) or list your business. Every report is checked before it shows.", href: "/dealzinfo/submit.html" },
];

export function startTour(force) {
  try { if (!force && localStorage.getItem(KEY)) return; } catch { /* ignore */ }
  let i = 0;
  const body = el("div", { class: "stack" });
  const dots = el("div", { class: "tour-dots", "aria-hidden": "true" });
  const back = el("button", { class: "button button-outline button-sm", type: "button", text: "Back" });
  const next = el("button", { class: "button button-gold button-sm", type: "button" });
  const done = () => { try { localStorage.setItem(KEY, "1"); } catch { /* ignore */ } overlay.remove(); };
  const overlay = el("div", { class: "search-overlay tour-overlay", role: "dialog", "aria-modal": "true", "aria-label": "Welcome to DealzInfo" }, [
    el("div", { class: "card tour-card stack" }, [
      el("div", { class: "row row-between" }, [el("p", { class: "eyebrow", text: "Welcome to DealzInfo" }), el("button", { class: "link-button", type: "button", onclick: done }, ["Skip ", icon("xmark")])]),
      body, dots,
      el("div", { class: "row row-between" }, [back, next]),
    ]),
  ]);
  function render() {
    const s = STEPS[i];
    body.replaceChildren(
      el("span", { class: "tour-icon" }, [icon(s.ic)]),
      el("h2", { text: `${i + 1}. ${s.title}` }),
      el("p", { class: "muted", text: s.text }),
      el("a", { class: "small", href: s.href, onclick: done }, ["Open ", s.title.toLowerCase(), " ", icon("arrow-right")]),
    );
    dots.replaceChildren(...STEPS.map((_, d) => el("span", { class: d === i ? "is-on" : "" })));
    back.disabled = i === 0;
    next.replaceChildren(i === STEPS.length - 1 ? "Get started" : "Next", " ", icon(i === STEPS.length - 1 ? "check" : "arrow-right"));
  }
  back.onclick = () => { i = Math.max(0, i - 1); render(); };
  next.onclick = () => { if (i === STEPS.length - 1) done(); else { i++; render(); } };
  overlay.addEventListener("keydown", (e) => { if (e.key === "Escape") done(); });
  render();
  document.body.append(overlay);
  next.focus();
}
