// Live three-currency converter using server-cached official and admin street rates.
import { copyText, el, icon, section, toast, whatsappShare } from "../kit.js";
import { request } from "../data.js";
import { CURRENCIES, SAMPLE_RATES } from "../catalog.js";

const ACTIVE_KEY = "dealz.fx.active";
const DEFAULT_CURRENCIES = ["NGN", "USD", "GBP"];
const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; }
};
const write = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
};
const formatAmount = (value) => value.toLocaleString("en-NG", {
  maximumFractionDigits: Math.abs(value) < 1 && value !== 0 ? 4 : 2,
});

function normalizeCurrencies(value) {
  const validCodes = new Set(CURRENCIES.map(({ code }) => code));
  const selected = Array.isArray(value) ? value.filter((code) => validCodes.has(code)) : [];
  const unique = [...new Set(selected)].slice(0, 3);
  for (const code of [...DEFAULT_CURRENCIES, ...CURRENCIES.map(({ code }) => code)]) {
    if (unique.length === 3) break;
    if (!unique.includes(code)) unique.push(code);
  }
  return unique;
}

export default async function currency(mount) {
  let active = normalizeCurrencies(read(ACTIVE_KEY, DEFAULT_CURRENCIES));
  const requestedCurrency = new URLSearchParams(location.search).get("add");
  if (requestedCurrency && CURRENCIES.some(({ code }) => code === requestedCurrency) && !active.includes(requestedCurrency)) {
    active[2] = requestedCurrency;
  }

  let official = { rates: SAMPLE_RATES, updatedAt: null };
  let street = {};
  let mode = "official";
  let sourceIndex = 0;
  let sourceValue = "1000";

  const status = el("p", { class: "small muted" });
  const grid = el("div", { class: "fx-grid" });
  const modeBox = el("div", { class: "chip-row", role: "group", "aria-label": "Rate type" });

  const rates = () => {
    if (mode === "official") return official.rates;
    const result = { ...official.rates };
    for (const [code, value] of Object.entries(street)) {
      if (value?.rate) result[code] = 1 / value.rate;
    }
    return result;
  };

  async function fetchRates(force) {
    status.replaceChildren(icon("spinner", "fas", "fa-spin"), " Getting latest rates…");
    try {
      official = await request(`/rates${force ? "?refresh=1" : ""}`);
      street = official.street || {};
    } catch {
      official = { rates: SAMPLE_RATES, updatedAt: null };
      street = {};
    }
    const hasLiveRates = Boolean(official.updatedAt);
    status.replaceChildren(
      icon(hasLiveRates ? "circle-check" : "triangle-exclamation"),
      hasLiveRates ? " Live official exchange rates" : " Showing sample rates — live rates unavailable right now.",
    );
    render();
  }

  function render() {
    write(ACTIVE_KEY, active);
    modeBox.replaceChildren(...[
      ["official", "Official rate", "building-columns"],
      ["street", "Yola street (BDC) rate", "shop"],
    ].map(([rateMode, label, iconName]) => el("button", {
      class: `chip${mode === rateMode ? " is-active" : ""}`,
      type: "button",
      "aria-pressed": String(mode === rateMode),
      onclick: () => {
        mode = rateMode;
        if (mode === "street" && !Object.keys(street).length) {
          toast("The admin hasn't set street rates yet — showing official rates");
        }
        render();
      },
    }, [icon(iconName), ` ${label}`])));

    grid.replaceChildren(...active.map((code, index) => {
      const selectedCurrency = CURRENCIES.find((item) => item.code === code);
      const select = el("select", {
        class: "input fx-currency-select",
        "aria-label": `Currency for card ${index + 1}`,
      }, CURRENCIES.map((item) => el("option", {
        value: item.code,
        disabled: item.code !== code && active.some((selected, otherIndex) => otherIndex !== index && selected === item.code),
      }, `${item.flag} ${item.code} — ${item.name}`)));
      select.value = code;
      select.addEventListener("change", () => {
        active[index] = select.value;
        render();
      });

      const input = el("input", {
        class: "input fx-input",
        type: "text",
        inputmode: "decimal",
        value: "",
        "aria-label": `Amount in ${selectedCurrency.name}`,
      });
      input.addEventListener("input", () => {
        sourceIndex = index;
        sourceValue = input.value.replace(/[^\d.,-]/g, "");
        input.value = sourceValue;
        update();
      });

      return el("article", { class: "card fx-card", "data-code": code, "data-index": index }, [
        el("div", { class: "card-head" }, [
          el("div", { class: "row" }, [
            el("span", { class: "fx-flag", "aria-hidden": "true", text: selectedCurrency.flag }),
            el("div", {}, [
              el("strong", { text: `${selectedCurrency.code} · ${selectedCurrency.symbol}` }),
              el("p", { class: "tiny muted", text: `${selectedCurrency.name} — ${selectedCurrency.country}` }),
            ]),
          ]),
        ]),
        select,
        input,
        el("p", { class: "tiny muted", "data-rate": index }),
        el("button", {
          class: "button button-outline button-sm",
          type: "button",
          "aria-label": `Copy ${code} amount`,
          onclick: () => copyText(`${input.value} ${active[index]}`),
        }, [icon("copy"), " Copy amount"]),
      ]);
    }));
    update();
  }

  function update() {
    const availableRates = rates();
    const numericAmount = sourceValue.trim() ? Number(sourceValue.replace(/,/g, "")) : NaN;
    const sourceCode = active[sourceIndex];
    const sourceRate = availableRates[sourceCode] || 1;
    const amountInNaira = numericAmount / sourceRate;

    grid.querySelectorAll("[data-index]").forEach((card) => {
      const index = Number(card.dataset.index);
      const code = active[index];
      const input = card.querySelector(".fx-input");
      const rate = card.querySelector("[data-rate]");
      if (index === sourceIndex) {
        input.value = sourceValue;
        rate.textContent = "Type an amount to convert between the selected currencies.";
      } else {
        input.value = Number.isFinite(numericAmount)
          ? formatAmount(amountInNaira * (availableRates[code] || 0))
          : "";
        rate.textContent = `1 ${code} = ${formatAmount(sourceRate / (availableRates[code] || 1))} ${sourceCode}`;
      }
      card.classList.toggle("is-source", index === sourceIndex);
    });
  }

  const shareText = () => {
    const values = [...grid.querySelectorAll("[data-code]")].map((card) =>
      `${card.dataset.code}: ${card.querySelector(".fx-input").value}`);
    return `Currency conversion (${mode === "street" ? "Yola street rate" : "official rate"}):\n${values.join("\n")}\nvia DealzInfo`;
  };

  mount.append(section("Live currency converter", "coins", [
    el("div", { class: "card stack" }, [
      el("div", { class: "row row-between" }, [
        status,
        el("button", {
          class: "button button-outline button-sm",
          type: "button",
          onclick: () => fetchRates(true),
        }, [icon("rotate-right"), " Refresh"]),
      ]),
      modeBox,
      el("p", { class: "tiny muted" }, [
        icon("circle-info"),
        " Choose one currency per card and type in any amount — the other two values update instantly. Street (BDC) rates are set by the DealzInfo admin and differ from bank rates.",
      ]),
      el("div", { class: "row" }, [
        el("button", {
          class: "button button-outline button-sm",
          type: "button",
          onclick: () => copyText(shareText()),
        }, [icon("copy"), " Copy all"]),
        el("button", {
          class: "button button-gold button-sm",
          type: "button",
          onclick: () => { window.open(whatsappShare(shareText()), "_blank", "noopener"); },
        }, [icon("whatsapp", "fab"), " Share result"]),
      ]),
    ]),
    grid,
  ], { sub: "Choose three currencies, enter an amount in any card, and see the other two update live." }));
  render();
  fetchRates(false);
}
