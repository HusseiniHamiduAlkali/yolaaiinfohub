// Live multi-currency converter (1, 2): server-cached official rates, admin street rates,
// favourites, 30-day sparklines, copy + share.
import { copyText, el, icon, section, toast, whatsappShare } from "../kit.js";
import { request } from "../data.js";
import { CURRENCIES, SAMPLE_RATES } from "../catalog.js";
import { sparkline } from "../charts.js";

const ACTIVE_KEY = "dealz.fx.active";
const FAV_KEY = "dealz.fx.fav";
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };
const fix = (v) => (Math.abs(v) < 1 && v !== 0 ? v.toFixed(4) : v.toFixed(2));

export default async function currency(mount) {
  let active = read(ACTIVE_KEY, ["NGN", "USD", "GBP", "EUR", "XAF", "SAR"]);
  const add = new URLSearchParams(location.search).get("add");
  if (add && CURRENCIES.some((c) => c.code === add) && !active.includes(add)) active.push(add);
  let favs = read(FAV_KEY, ["USD"]);
  let official = { rates: SAMPLE_RATES, updatedAt: null };
  let street = {};
  let history = {};
  let mode = "official";
  let baseCode = "NGN", baseValue = 1000;

  const status = el("p", { class: "small muted" });
  const grid = el("div", { class: "fx-grid" });
  const addSel = el("select", { class: "input", "aria-label": "Add a currency" });
  const modeBox = el("div", { class: "chip-row", role: "group", "aria-label": "Rate type" });

  const rates = () => {
    if (mode === "official") return official.rates;
    const r = { ...official.rates };
    for (const [code, s] of Object.entries(street)) if (s?.rate) r[code] = 1 / s.rate; // street rate = naira per 1 unit
    return r;
  };

  async function fetchRates(force) {
    status.replaceChildren(icon("spinner", "fas", "fa-spin"), " Getting latest rates…");
    try {
      official = await request(`/rates${force ? "?refresh=1" : ""}`);
      street = official.street || {};
      try { history = (await request("/rates/history")).history || {}; } catch { history = {}; }
    } catch {
      official = { rates: SAMPLE_RATES, updatedAt: null };
    }
    const when = official.updatedAt ? new Date(official.updatedAt).toLocaleString() : null;
    status.replaceChildren(icon(when ? "circle-check" : "triangle-exclamation"), when ? ` Official rates · last updated ${when}` : " Showing sample rates — live rates unavailable right now.");
    render();
  }

  function render() {
    const r = rates();
    const ngn = baseValue / (r[baseCode] || 1);
    const ordered = [...active].sort((a, b) => Number(favs.includes(b)) - Number(favs.includes(a)));
    modeBox.replaceChildren(...[["official", "Official rate", "building-columns"], ["street", "Yola street (BDC) rate", "shop"]].map(([m, l, ic]) =>
      el("button", { class: `chip${mode === m ? " is-active" : ""}`, type: "button", "aria-pressed": String(mode === m), onclick: () => { mode = m; if (m === "street" && !Object.keys(street).length) toast("The admin hasn't set street rates yet — showing official rates"); render(); } }, [icon(ic), ` ${l}`])));
    grid.replaceChildren(...ordered.map((code) => {
      const c = CURRENCIES.find((x) => x.code === code);
      const value = ngn * (r[code] || 0);
      const input = el("input", { class: "input fx-input", inputmode: "decimal", value: code === baseCode ? String(baseValue) : value ? fix(value) : "", "aria-label": `Amount in ${c.name}` });
      input.addEventListener("input", () => {
        const n = Number(input.value.replace(/,/g, ""));
        if (!Number.isFinite(n)) return;
        baseCode = code; baseValue = n;
        const nn = n / (r[code] || 1);
        grid.querySelectorAll("[data-code]").forEach((card) => {
          const oc = card.dataset.code;
          if (oc !== code) card.querySelector(".fx-input").value = fix(nn * (r[oc] || 0));
        });
      });
      const s = street[code];
      const hist = (history[code] || []).map((h) => 1 / h);
      const fav = favs.includes(code);
      return el("article", { class: `card fx-card${fav ? " is-fav" : ""}`, "data-code": code }, [
        el("div", { class: "card-head" }, [
          el("div", { class: "row" }, [el("span", { class: "fx-flag", "aria-hidden": "true", text: c.flag }), el("div", {}, [el("strong", { text: `${c.code} · ${c.symbol}` }), el("p", { class: "tiny muted", text: `${c.name} — ${c.country}` })])]),
          el("div", { class: "row" }, [
            el("button", { class: `icon-button${fav ? " is-on" : ""}`, type: "button", "aria-pressed": String(fav), "aria-label": fav ? `Unpin ${code}` : `Pin ${code} to the top`, onclick: () => { favs = fav ? favs.filter((f) => f !== code) : [...favs, code]; write(FAV_KEY, favs); render(); } }, [icon("thumbtack")]),
            code !== "NGN" && el("button", { class: "icon-button", type: "button", "aria-label": `Remove ${code}`, onclick: () => { active = active.filter((a) => a !== code); write(ACTIVE_KEY, active); render(); } }, [icon("xmark")]),
          ]),
        ]),
        input,
        code !== "NGN" && el("p", { class: "tiny muted" }, [`1 ${code} = ₦${(1 / (official.rates[code] || 1)).toLocaleString(undefined, { maximumFractionDigits: 2 })} official`, s?.rate ? ` · ₦${Number(s.rate).toLocaleString()} street (set ${new Date(s.updatedAt).toLocaleDateString()})` : ""]),
        el("div", { class: "row row-between" }, [hist.length > 1 ? sparkline(hist) : el("span", { class: "tiny muted", text: code === "NGN" ? "" : "30-day history builds daily" }),
          el("button", { class: "icon-button", type: "button", "aria-label": `Copy ${code} amount`, onclick: () => copyText(`${input.value} ${code}`) }, [icon("copy")])]),
      ]);
    }));
    addSel.replaceChildren(el("option", { value: "", text: "Add a currency…" }), ...CURRENCIES.filter((c) => !active.includes(c.code)).map((c) => el("option", { value: c.code, text: `${c.flag} ${c.code} — ${c.name}` })));
  }
  addSel.addEventListener("change", () => { if (addSel.value) { active.push(addSel.value); write(ACTIVE_KEY, active); render(); } });

  const shareText = () => {
    const parts = [...grid.querySelectorAll("[data-code]")].map((card) => `${card.dataset.code}: ${card.querySelector(".fx-input").value}`);
    return `Currency conversion (${mode === "street" ? "Yola street rate" : "official rate"}):\n${parts.join("\n")}\nvia DealzInfo`;
  };
  mount.append(section("Live currency converter", "coins", [
    el("div", { class: "card stack" }, [
      el("div", { class: "row row-between" }, [status, el("button", { class: "button button-outline button-sm", type: "button", onclick: () => fetchRates(true) }, [icon("rotate-right"), " Refresh"])]),
      modeBox,
      el("p", { class: "tiny muted" }, [icon("circle-info"), " Type in any box — every other currency updates instantly. Street (BDC) rates are set by the DealzInfo admin and differ from bank rates."]),
      el("div", { class: "row" }, [addSel,
        el("button", { class: "button button-outline button-sm", type: "button", onclick: () => copyText(shareText()) }, [icon("copy"), " Copy all"]),
        el("button", { class: "button button-gold button-sm", type: "button", onclick: () => { window.open(whatsappShare(shareText()), "_blank", "noopener"); } }, [icon("whatsapp", "fab"), " Share result"])]),
    ]),
    grid,
  ], { sub: "Pick your currencies, type an amount once, and see all the others live." }));
  render();
  fetchRates(false);
}
