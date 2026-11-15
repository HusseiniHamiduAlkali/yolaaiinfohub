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
