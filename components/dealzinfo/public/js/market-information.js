import { api } from "./api.js";
import { el } from "./ui.js";

export const DEALZ_MARKETS = [
  { id: "mkt-girei-main", name: "Girei Main Market", area: "Girei", lga: "Girei", lat: 9.3392, lng: 12.55 },
  { id: "mkt-song-main", name: "Song Main Market", area: "Song", lga: "Song", lat: 9.825, lng: 12.632 },
  { id: "mkt-gombi-main", name: "Gombi Main Market", area: "Gombi", lga: "Gombi", lat: 10.167, lng: 12.741 },
  { id: "mkt-ganye-main", name: "Ganye Main Market", area: "Ganye", lga: "Ganye", lat: 8.435, lng: 12.051 },
  { id: "mkt-fufore-main", name: "Fufore Main Market", area: "Fufore", lga: "Fufore", lat: 9.222, lng: 12.65 },
  { id: "mkt-shigari-fufore", name: "Shigari Market, Fufore", area: "Fufore", lga: "Fufore", lat: 9.19, lng: 12.72 },
  { id: "mkt-gurin-fufore", name: "Gurin Market, Fufore", area: "Fufore", lga: "Fufore", lat: 9.15, lng: 12.77 },
  { id: "mkt-jada-main", name: "Jada Main Market", area: "Jada", lga: "Jada", lat: 8.758, lng: 12.157 },
  { id: "mkt-mayo-belwa-main", name: "Mayo-Belwa Main Market", area: "Mayo-Belwa", lga: "Mayo-Belwa", lat: 9.055, lng: 12.058 },
  { id: "mkt-toungo-main", name: "Toungo Main Market", area: "Toungo", lga: "Toungo", lat: 8.12, lng: 12.045 },
];

export const GRAIN_MEASURE_OPTIONS = ["Kwano/mudu", "Kwanon-shaa", "Reza"];
export const GRAIN_SACK_OPTIONS = ["Alaji Baba gana sacks", "Delta sacks", "Alaji mai gana sacks"];

export const DEALZ_COMMODITIES = [
  { id: "cmd-rice", name: "Rice (shinkafa)", matches: ["rice"], image: "../img/items/cmd-rice.jpg" },
  { id: "cmd-maize", name: "Maize/corn (masara)", matches: ["maize", "corn"], image: "../img/items/cmd-maize.jpg" },
  { id: "cmd-guinea-corn", name: "Guinea corn (dawa)", matches: ["guinea corn", "sorghum"], image: "../img/items/cmd-sorghum.jpg" },
  { id: "cmd-millet", name: "Millet (gero)", matches: ["millet"], image: "../img/items/cmd-millet.jpg" },
  { id: "cmd-beans", name: "Beans (wake)", matches: ["beans"], image: "../img/items/cmd-beans.jpg" },
  { id: "cmd-soybeans", name: "Soybeans (waken-suya)", matches: ["soybeans", "soy bean"], image: "../img/items/cmd-soybeans.jpg" },
  { id: "cmd-groundnut", name: "Groundnut (gyaɗa)", matches: ["groundnut", "groundnuts", "peanut", "peanuts"], image: "../img/items/cmd-groundnut.jpg" },
  { id: "cmd-wheat", name: "Wheat (Alkama)", matches: ["wheat"], image: "../img/items/cmd-wheat.jpg" },
  { id: "cmd-sesame-seeds", name: "Sesame seeds (riɗi)", matches: ["sesame", "sesame seeds"], image: "../img/items/cmd-sesame-seeds.jpg" },
  { id: "cmd-fonio", name: "Fonio (acha)", matches: ["fonio", "acha"], image: "../img/items/cmd-fonio.jpg" },
];

function normalized(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("en")
    .replace(/[^a-z0-9]/g, "");
}

function commodityFor(quote) {
  const id = normalized(quote.commodity?.id);
  const name = normalized(quote.commodity?.name);
  const localName = normalized(quote.commodity?.localName);
  return DEALZ_COMMODITIES.find((commodity) =>
    id === normalized(commodity.id) ||
    commodity.matches.some((match) => [name, localName].includes(normalized(match))),
  );
}

function marketFor(quote) {
  const id = String(quote.market?.id || "");
  const name = normalized(quote.market?.name);
  return DEALZ_MARKETS.find((market) =>
    market.id === id || [market.name, ...(market.aliases || [])].some((alias) => normalized(alias) === name),
  );
}

export function marketPriceSummaries(quotes, commodity, selectedMarketId = "") {
  const byUnit = new Map();
  for (const quote of quotes) {
    if (quote.record?.status !== "VERIFIED" || commodityFor(quote)?.id !== commodity.id) continue;
    const market = marketFor(quote);
    const price = Number(quote.record.price);
    const unit = String(quote.record.unit || "").trim();
    if (!market || !Number.isFinite(price) || price <= 0 || !unit) continue;
    if (selectedMarketId && market.id !== selectedMarketId) continue;

    if (!byUnit.has(unit)) byUnit.set(unit, new Map());
    const byMarket = byUnit.get(unit);
    if (!byMarket.has(market.id)) byMarket.set(market.id, []);
    byMarket.get(market.id).push(quote);
  }

  return [...byUnit].map(([unit, byMarket]) => {
    const marketAverages = [...byMarket.values()].map((marketQuotes) =>
      marketQuotes.reduce((total, quote) => total + Number(quote.record.price), 0) / marketQuotes.length,
    );
    const latestDate = [...byMarket.values()]
      .flat()
      .map((quote) => String(quote.record.date || ""))
      .sort()
      .at(-1) || "";
    return {
      unit,
      price: marketAverages.reduce((total, value) => total + value, 0) / marketAverages.length,
      marketCount: byMarket.size,
      quoteCount: [...byMarket.values()].reduce((total, rows) => total + rows.length, 0),
      latestDate,
    };
  }).sort((a, b) => a.unit.localeCompare(b.unit));
}

function renderMarketCards(container, focusMarket) {
  container.replaceChildren(...DEALZ_MARKETS.map((market) => {
    const button = el("button", {
      class: "button button-sm dealz-map-button",
      type: "button",
      "aria-label": `View ${market.name} on map`,
      onclick: () => focusMarket(market),
    }, [el("i", { class: "fas fa-map-location-dot", "aria-hidden": "true" }), " Show on map"]);
    const card = el("article", { class: "card stack dealz-market-card", id: market.id }, [
      el("div", { class: "card-head" }, [
        el("div", {}, [
          el("h2", { text: market.name }),
          el("p", { class: "small muted", text: `Local government: ${market.lga}` }),
        ]),
        el("span", { class: "badge badge-gold", text: "Market listing" }),
      ]),
      el("dl", { class: "dealz-market-details" }, [
        el("div", {}, [el("dt", {}, [el("i", { class: "fas fa-location-dot", "aria-hidden": "true" }), " Area"]), el("dd", { text: market.area })]),
        el("div", {}, [el("dt", {}, [el("i", { class: "fas fa-calendar-day", "aria-hidden": "true" }), " Market day"]), el("dd", { text: "Not confirmed" })]),
        el("div", {}, [el("dt", {}, [el("i", { class: "fas fa-scale-balanced", "aria-hidden": "true" }), " Grain measure"]), el("dd", { text: `Not confirmed · ${GRAIN_MEASURE_OPTIONS.join(", ")}` })]),
        el("div", {}, [el("dt", {}, [el("i", { class: "fas fa-sack-xmark", "aria-hidden": "true" }), " Grain sack type"]), el("dd", { text: `Not confirmed · ${GRAIN_SACK_OPTIONS.join(", ")}` })]),
      ]),
      el("p", { class: "tiny muted dealz-market-note", text: "Confirm market schedules, measures and sack types with traders. Map pin is approximate." }),
      el("div", { class: "dealz-market-actions" }, [button]),
    ]);
    return card;
  }));
}

function renderPriceCards(container, quotes, selectedMarketId) {
  container.replaceChildren(...DEALZ_COMMODITIES.map((commodity) => {
    const summaries = marketPriceSummaries(quotes, commodity, selectedMarketId);
    const priceRows = summaries.length
      ? summaries.map((summary) => el("p", { class: "price" }, [
        new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(summary.price),
        el("span", { class: "small muted", text: ` / ${summary.unit}` }),
      ]))
      : [el("p", { class: "price muted", text: "No reported price" })];
    const detail = summaries.length
      ? summaries.map((summary) => selectedMarketId
        ? `${summary.quoteCount} verified quote${summary.quoteCount === 1 ? "" : "s"}`
        : `Average across ${summary.marketCount} market${summary.marketCount === 1 ? "" : "s"}`).join(" · ")
      : "No verified report is available for this commodity yet.";
    return el("article", { class: "card stack-sm dealz-price-card" }, [
      commodity.image && el("div", { class: "item-visual item-visual-md" }, [
        el("img", {
          src: new URL(commodity.image, import.meta.url).href,
          alt: commodity.name,
          loading: "lazy",
          decoding: "async",
        }),
      ]),
      el("h2", { text: commodity.name }),
      ...priceRows,
      el("p", { class: "tiny muted", text: detail }),
    ]);
  }));
}

function mountMarketMap(marketList, mapElement, mapStatus, mapSection) {
  let map = null;
  let markers = new Map();
  let loading = null;

  function setStatus(message) {
    mapStatus.textContent = message;
  }

  async function ensureMap() {
    if (map) return map;
    if (loading) return loading;
    if (typeof window.ensureGoogleMapsSDK !== "function") {
      setStatus("The Google Maps loader is unavailable. Reload the page and try again.");
      return null;
    }

    setStatus("Loading satellite map…");
    loading = window.ensureGoogleMapsSDK().then((maps) => {
      map = new maps.Map(mapElement, {
        center: { lat: 9.4, lng: 12.5 },
        zoom: 7,
        mapTypeId: "hybrid",
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: true,
      });
      const bounds = new maps.LatLngBounds();
      markers = new Map(DEALZ_MARKETS.map((market) => {
        const position = { lat: market.lat, lng: market.lng };
        bounds.extend(position);
        const marker = new maps.Marker({
          map,
          position,
          title: market.name,
          icon: {
            path: maps.SymbolPath.CIRCLE,
            scale: 7,
            fillColor: "#d6aa35",
            fillOpacity: 1,
            strokeColor: "#ffffff",
            strokeWeight: 2,
          },
        });
        return [market.id, marker];
      }));
      map.fitBounds(bounds, 36);
      setStatus(`Showing ${markers.size} listed markets. Pin positions are approximate.`);
      return map;
    }).catch((error) => {
      const message = window.YolaGoogleMaps?.safeErrorMessage
        ? window.YolaGoogleMaps.safeErrorMessage(error)
        : error.message || "Unknown map loading error";
      setStatus(`Map unavailable: ${message}`);
      loading = null;
      return null;
    });
    return loading;
  }

  async function focusMarket(market) {
    mapSection.scrollIntoView({ behavior: "smooth", block: "start" });
    const activeMap = await ensureMap();
    if (!activeMap) return;
    window.google.maps.event.trigger(activeMap, "resize");
    activeMap.panTo({ lat: market.lat, lng: market.lng });
    activeMap.setZoom(15);
    markers.get(market.id)?.setZIndex(window.google.maps.Marker.MAX_ZINDEX + 1);
  }

  renderMarketCards(marketList, focusMarket);
  const visibilityObserver = new MutationObserver(() => {
    if (!mapSection.closest("main")?.hidden) ensureMap();
  });
  visibilityObserver.observe(mapSection.closest("main"), { attributes: true, attributeFilter: ["hidden"] });
  if (!mapSection.closest("main")?.hidden) ensureMap();
}

export function initializeDealzMarketInformation() {
  const marketList = document.querySelector('[data-category="Markets"] #dealz-market-list');
  const mapElement = document.querySelector('[data-category="Markets"] #dealz-market-map');
  const mapStatus = document.querySelector('[data-category="Markets"] #dealz-market-map-status');
  const mapSection = document.querySelector('[data-category="Markets"] #dealz-market-map-section');
  const marketSelect = document.querySelector('[data-category="Prices"] #dealz-price-market');
  const priceCards = document.querySelector('[data-category="Prices"] #dealz-price-cards');
  const priceStatus = document.querySelector('[data-category="Prices"] #dealz-price-status');
  if (!marketList || !mapElement || !mapStatus || !mapSection || !marketSelect || !priceCards || !priceStatus) return;

  mountMarketMap(marketList, mapElement, mapStatus, mapSection);
  marketSelect.append(...DEALZ_MARKETS.map((market) => el("option", { value: market.id, text: market.name })));

  let quotes = [];
  let pricesLoaded = false;
  function renderSelectedPrices() {
    if (!pricesLoaded) return;
    renderPriceCards(priceCards, quotes, marketSelect.value);
    const market = DEALZ_MARKETS.find((item) => item.id === marketSelect.value);
    priceStatus.textContent = market
      ? `Showing reported prices for ${market.name}.`
      : "Showing average reported prices across the listed markets.";
  }

  async function loadPrices() {
    priceStatus.textContent = "Loading verified market prices…";
    try {
      const data = await api.bootstrap();
      quotes = data.quotes || [];
      pricesLoaded = true;
      renderSelectedPrices();
    } catch (error) {
      priceCards.replaceChildren(el("p", {
        class: "notice notice-error",
        role: "alert",
        text: `Prices couldn't be loaded: ${error.message}`,
      }));
      priceStatus.replaceChildren(
        document.createTextNode("Price data is unavailable. "),
        el("button", { class: "button button-outline button-sm", type: "button", text: "Try again", onclick: loadPrices }),
      );
    }
  }

  marketSelect.addEventListener("change", renderSelectedPrices);
  loadPrices();
}

if (typeof document !== "undefined") initializeDealzMarketInformation();
