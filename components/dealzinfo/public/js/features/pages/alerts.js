import { el, emptyBox, icon, section, sourceNotice } from "../kit.js";
import { loadData } from "../data.js";

export default async function alerts(mount) {
  const result = await loadData();
  const notice = sourceNotice(result);
  if (notice) mount.append(notice);

  const items = result.data.alerts || [];
  const iconFor = {
    up: "arrow-trend-up",
    down: "arrow-trend-down",
    stale: "clock",
    info: "circle-info",
  };
  const cards = items.length
    ? items.map((item) => el("article", { class: "card stack-sm" }, [
      el("div", { class: "card-head" }, [
        el("h3", {}, [icon(iconFor[item.severity] || "bell"), ` ${item.title}`]),
        el("span", { class: "badge", text: item.severity || "update" }),
      ]),
      el("p", { class: "small muted", text: item.detail || "" }),
      item.createdAt && el("p", { class: "tiny muted", text: new Date(item.createdAt).toLocaleString() }),
      el("a", {
        class: "button button-outline button-sm",
        href: item.commodityId
          ? `/dealzinfo/prices.html?commodity=${encodeURIComponent(item.commodityId)}`
          : "/dealzinfo/markets.html",
        text: item.commodityId ? "View price records" : "Browse markets",
      }),
    ]))
    : [emptyBox("No current market alerts", "Alerts appear when verified market reports indicate a notable price movement or data update.")];

  mount.append(section("Market alerts", "bell", cards, {
    sub: "Updates are based on stored DealzInfo reports; prices are never simulated.",
  }));
}
