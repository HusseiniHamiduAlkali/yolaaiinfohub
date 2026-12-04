// Shared building blocks for the feature layer.
import { el, icon, toast } from "../ui.js";
import { formatNaira } from "../shared/format.js";
import { categoryInfo, categoryOf, iconOf, imageOf } from "./catalog.js";

export { el, icon, toast, formatNaira };

/** Photo with icon fallback. size: "sm" | "md" | "lg" */
export function itemVisual(id, { size = "md", name = "", category } = {}) {
  const cat = categoryInfo(categoryOf(id, category));
  const box = el("span", { class: `item-visual item-visual-${size}`, style: `--tint:${cat.tint}` });
  const fallback = () => { box.replaceChildren(icon(iconOf(id, category))); box.classList.add("is-icon"); };
  const src = imageOf(id);
  if (!src) { fallback(); return box; }
  const img = el("img", { src, alt: name ? `Photo of ${name}` : "", loading: "lazy", decoding: "async", width: 600, height: 600 });
  img.addEventListener("error", fallback, { once: true });
  box.append(img);
  return box;
}

export function itemIcon(id, category) {
  const cat = categoryInfo(categoryOf(id, category));
  return el("span", { class: "item-icon", style: `--tint:${cat.tint}`, "aria-hidden": "true" }, [icon(iconOf(id, category))]);
}

/** High / Medium / Low from report count, freshness and verification. */
export function confidence(quote) {
  const reports = quote.reports ?? quote.reportCount ?? 1;
  const age = quote.staleDays ?? 0;
  const verified = quote.record?.status === "VERIFIED";
  let score = Math.min(reports, 5) * 8;
  score += age <= 1 ? 35 : age <= 3 ? 22 : age <= 7 ? 10 : 0;
  score += verified ? 25 : 8;
  const level = score >= 70 ? "High" : score >= 45 ? "Medium" : "Low";
  const why = `${reports} report${reports === 1 ? "" : "s"} · ${age === 0 ? "updated today" : `${age} day${age === 1 ? "" : "s"} old`} · ${verified ? "verified by DealzInfo" : "not yet verified"}`;
  return { level, score, why };
}

export function confidenceBadge(quote) {
  const c = confidence(quote);
  const cls = c.level === "High" ? "badge-down" : c.level === "Medium" ? "badge-gold" : "badge-warn";
  return el("span", { class: `badge ${cls} conf-badge`, title: c.why, tabindex: "0", "aria-label": `${c.level} confidence: ${c.why}` }, [icon("shield-halved"), ` ${c.level} confidence`]);
}

export function sourceNotice(result, onRetry) {
  if (result.source === "live") return null;
  const saved = result.savedAt ? new Date(result.savedAt).toLocaleString() : "";
  const msg = result.source === "saved"
    ? `You're offline — showing last saved data from ${saved}.`
    : "Live data isn't reachable right now — showing catalogue and directory examples only. Market prices are not simulated.";
  return el("div", { class: "notice notice-soft row row-between" }, [
    el("span", {}, [icon(result.source === "saved" ? "wifi" : "flask"), ` ${msg}`]),
    onRetry && el("button", { class: "button button-outline button-sm", type: "button", onclick: onRetry }, [icon("rotate-right"), " Try again"]),
  ]);
}

export function skeletonGrid(count = 6, cls = "grid grid-3") {
  return el("div", { class: cls, "aria-hidden": "true" }, Array.from({ length: count }, () => el("div", { class: "skeleton-card" }, [el("span", { class: "sk-img" }), el("span", { class: "sk-line" }), el("span", { class: "sk-line short" })])));
}

export function emptyBox(title, detail, action) {
  return el("div", { class: "empty" }, [
    icon("inbox", "fas", "empty-icon"),
    el("p", { class: "strong", text: title }),
    detail && el("p", { class: "small muted", text: detail }),
    action && el("a", { class: "button button-gold button-sm", href: action.href, text: action.label }),
  ]);
}

export function section(title, iconName, children, { id, sub } = {}) {
  return el("section", { class: "stack feature-section", id }, [
    el("div", { class: "section-head" }, [el("h2", {}, [icon(iconName), ` ${title}`]), sub && el("p", { class: "section-copy", text: sub })]),
    ...[].concat(children),
  ]);
}

export function stars(value, max = 5) {
  const full = Math.round(value);
  return el("span", { class: "stars", role: "img", "aria-label": `${value.toFixed(1)} out of ${max} stars` }, Array.from({ length: max }, (_, i) => icon("star", i < full ? "fas" : "far")));
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast("Copied"); } catch { toast("Couldn't copy on this device", "error"); }
}

export const whatsappShare = (text) => `https://wa.me/?text=${encodeURIComponent(text)}`;

export const pageName = () => {
  const embeddedPage = new URLSearchParams(location.search).get("dealzPage");
  if (embeddedPage) return embeddedPage.toLowerCase();
  return (location.pathname.split("/").pop() || "index.html").replace(/\.html$/, "") || "index";
};
