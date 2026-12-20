// Today in Yola dashboard with an AI-generated market briefing.
import { el, icon, section, sourceNotice } from "../kit.js";
import { loadData, retryLoad } from "../data.js";
import { api } from "../../api.js";
import { buildMarketBriefingRequest, extractGeminiText } from "../briefing.mjs";

const QUICK = [
  ["basket-shopping", "Check prices", "Prices"],
  ["coins", "Convert money", "Currency"],
  ["cart-shopping", "Compare basket", "Compare"],
  ["camera", "Report a price", "Submit"],
  ["location-dot", "Find a market", "Markets"],
  ["calendar-days", "Market days", "Calendar"],
];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default async function dashboard(mount) {
  const now = new Date();
  const head = el("section", { class: "today-band card" }, [
    el("div", {}, [
      el("p", { class: "eyebrow", text: now.toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) }),
      el("h2", {}, [`${greeting()} — here's `, el("span", { class: "gold-text", text: "Today in Yola" })]),
    ]),
    el("div", { class: "quick-grid" }, QUICK.map(([ic, label, target]) => el("button", { class: "quick-tile", type: "button", "data-filter-target": target }, [el("span", { class: "quick-icon" }, [icon(ic)]), el("span", { text: label })]))),
  ]);
  const summary = el("div", { class: "card summary-card" }, [el("div", { class: "skeleton" })]);
  mount.append(head, section("Today's briefing", "newspaper", summary, {
    sub: "AI-generated from verified reports; any preview without report data is clearly labeled fictional.",
  }));

  const result = await loadData();
  const { data } = result;
  const notice = sourceNotice(result, async () => { await retryLoad(); location.reload(); });
  if (notice) head.after(notice);
  const briefingRequest = buildMarketBriefingRequest(data.quotes);
  try {
    const response = await api.generateText(briefingRequest.prompt);
    const text = extractGeminiText(response);
    summary.replaceChildren(
      el("p", {
        class: "tiny muted",
        text: briefingRequest.fictional
          ? "Fictional preview — not based on verified prices."
          : "AI summary of verified market reports.",
      }),
      el("p", { class: "lead" }, [icon("quote-left", "fas", "gold-text"), " ", text]),
    );
  } catch (error) {
    summary.replaceChildren(el("p", {
      class: "small notice notice-error",
      role: "status",
      text: `AI briefing unavailable: ${error.message}`,
    }));
  }
}
