import { applyStoredTheme, toggleTheme } from "./local.js";

applyStoredTheme();

const nav = document.querySelector(".site-nav");
const navToggle = document.querySelector(".nav-toggle");
navToggle?.addEventListener("click", () => {
  const open = nav?.getAttribute("data-open") !== "true";
  nav?.setAttribute("data-open", String(open));
  navToggle.setAttribute("aria-expanded", String(open));
  navToggle.setAttribute("aria-label", open ? "Hide sections menu" : "Show sections menu");

  const icon = navToggle.querySelector("i");
  icon?.classList.toggle("fa-bars", !open);
  icon?.classList.toggle("fa-xmark", open);
});

const themeButton = document.querySelector("[data-theme-toggle]");
const updateThemeIcon = () => {
  const icon = themeButton?.querySelector("i");
  if (!icon) return;
  const dark = document.documentElement.classList.contains("dark");
  icon.classList.toggle("fa-moon", !dark);
  icon.classList.toggle("fa-sun", dark);
};

updateThemeIcon();
themeButton?.addEventListener("click", () => {
  toggleTheme();
  updateThemeIcon();
});

// Reveal sections and cards as they scroll into view.
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (!reduceMotion && "IntersectionObserver" in window) {
  const targets = document.querySelectorAll("main section .card, main .guide-grid > *, .faq details, .live-panel");
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) { entry.target.classList.add("is-visible"); io.unobserve(entry.target); }
    }
  }, { rootMargin: "0px 0px -40px 0px" });
  targets.forEach((t, i) => {
    if (t.getBoundingClientRect().top < window.innerHeight) return;
    t.classList.add("reveal");
    t.style.transitionDelay = `${(i % 3) * 70}ms`;
    io.observe(t);
  });
}

// Count up headline numbers (e.g. "180 days", "7+", "10").
document.querySelectorAll(".stat .value").forEach((node) => {
  const match = node.textContent.match(/^(\D*)([\d,]+)(.*)$/);
  if (!match || reduceMotion) return;
  const [, before, digits, after] = match;
  const target = Number(digits.replace(/,/g, ""));
  if (!target) return;
  const start = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - start) / 900);
    node.textContent = `${before}${Math.round(target * (1 - (1 - p) ** 3)).toLocaleString()}${after}`;
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
});

if (document.querySelector(".live-panel[data-live]")) import("./live.js");

// v4 feature layer (search, tour, photos, live features per page)
import("./features/boot.js").catch((error) => {
  console.error("Failed to load DealzInfo page features:", error);
  const mount = document.querySelector("main:not([hidden]) .wrap");
  if (!mount || mount.querySelector("[data-dealz-feature-error]")) return;
  const notice = document.createElement("div");
  notice.className = "notice notice-error";
  notice.setAttribute("role", "alert");
  notice.dataset.dealzFeatureError = "true";
  notice.textContent = "DealzInfo tools couldn't load. Reload the page to try again.";
  mount.append(notice);
});
import("./market-information.js").catch((error) => {
  console.error("Failed to load Dealz market information:", error);
});
