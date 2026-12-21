import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  DEALZ_COMMODITIES,
  DEALZ_MARKETS,
  GRAIN_MEASURE_OPTIONS,
  GRAIN_SACK_OPTIONS,
  marketPriceSummaries,
} from "../public/js/market-information.js";
import { CATALOG_COMMODITIES } from "../catalog-data.js";
import { MARKETS } from "../server/seed-data.js";
import { SAMPLE_MARKETS } from "../public/js/features/data.js";

test("Dealz market information exposes exactly the requested markets and commodities", () => {
  assert.equal(DEALZ_MARKETS.length, 10);
  assert.deepEqual(DEALZ_MARKETS.map(({ name }) => name), [
    "Girei Main Market",
    "Song Main Market",
    "Gombi Main Market",
    "Ganye Main Market",
    "Fufore Main Market",
    "Shigari Market, Fufore",
    "Gurin Market, Fufore",
    "Jada Main Market",
    "Mayo-Belwa Main Market",
    "Toungo Main Market",
  ]);
  assert.deepEqual(
    MARKETS.map(({ id, name, area, lga, lat, lng }) => ({ id, name, area, lga, lat, lng })),
    DEALZ_MARKETS.map(({ id, name, area, lga, lat, lng }) => ({ id, name, area, lga, lat, lng })),
  );
  assert.deepEqual(GRAIN_MEASURE_OPTIONS, ["Kwano/mudu", "Kwanon-shaa", "Reza"]);
  assert.deepEqual(GRAIN_SACK_OPTIONS, ["Alaji Baba gana sacks", "Delta sacks", "Alaji mai gana sacks"]);
  assert.ok(MARKETS.every(({ lga, marketDay, grainMeasure, grainSack }) =>
    lga && marketDay === null && grainMeasure === null && grainSack === null));
  assert.deepEqual(DEALZ_COMMODITIES.map(({ name }) => name), [
    "Rice (shinkafa)",
    "Maize/corn (masara)",
    "Guinea corn (dawa)",
    "Millet (gero)",
    "Beans (wake)",
    "Soybeans (waken-suya)",
    "Groundnut (gyaɗa)",
    "Wheat (Alkama)",
    "Sesame seeds (riɗi)",
    "Fonio (acha)",
  ]);
  assert.ok(DEALZ_COMMODITIES.every(({ id }) =>
    CATALOG_COMMODITIES.some((commodity) => commodity.id === id)));
});

test("the browser-only market guide has a static fallback when the API is offline", () => {
  assert.deepEqual(
    SAMPLE_MARKETS.map(({ id, name, area, lat, lng }) => ({ id, name, area, lat, lng })),
    DEALZ_MARKETS.map(({ id, name, area, lat, lng }) => ({ id, name, area, lat, lng })),
  );
  assert.ok(SAMPLE_MARKETS.every((market) =>
    Array.isArray(market.categories) && market.description && market.openingHours === "Not confirmed"));
});

test("price cards use the available matching commodity photos", () => {
  const imageCommodities = DEALZ_COMMODITIES.filter(({ image }) => image);
  assert.deepEqual(imageCommodities.map(({ id, image }) => [id, image]), [
    ["cmd-rice", "../img/items/cmd-rice.jpg"],
    ["cmd-maize", "../img/items/cmd-maize.jpg"],
    ["cmd-guinea-corn", "../img/items/cmd-sorghum.jpg"],
    ["cmd-millet", "../img/items/cmd-millet.jpg"],
    ["cmd-beans", "../img/items/cmd-beans.jpg"],
    ["cmd-soybeans", "../img/items/cmd-soybeans.jpg"],
    ["cmd-groundnut", "../img/items/cmd-groundnut.jpg"],
    ["cmd-wheat", "../img/items/cmd-wheat.jpg"],
    ["cmd-sesame-seeds", "../img/items/cmd-sesame-seeds.jpg"],
    ["cmd-fonio", "../img/items/cmd-fonio.jpg"],
  ]);
  const marketInformationUrl = new URL("../public/js/market-information.js", import.meta.url);
  for (const { image } of imageCommodities) {
    const bytes = readFileSync(new URL(image, marketInformationUrl));
    assert.deepEqual([...bytes.subarray(0, 2)], [0xff, 0xd8]);
  }
});

test("average prices compare like units and weight each listed market equally", () => {
  const rice = DEALZ_COMMODITIES[0];
  const quotes = [
    { commodity: { id: "cmd-rice", name: "Rice" }, market: { id: "mkt-girei-main" }, record: { status: "VERIFIED", price: 100, unit: "kg", date: "2026-12-01" } },
    { commodity: { id: "cmd-rice", name: "Rice" }, market: { id: "mkt-girei-main" }, record: { status: "VERIFIED", price: 120, unit: "kg", date: "2026-12-02" } },
    { commodity: { id: "cmd-rice", name: "Rice" }, market: { id: "mkt-song-main" }, record: { status: "VERIFIED", price: 200, unit: "kg", date: "2026-12-03" } },
    { commodity: { id: "cmd-rice", name: "Rice" }, market: { id: "mkt-song-main" }, record: { status: "VERIFIED", price: 900, unit: "bag", date: "2026-12-03" } },
    { commodity: { id: "cmd-rice", name: "Rice" }, market: { id: "mkt-gombi-main" }, record: { status: "VERIFIED", price: 500, unit: "kg", date: "2026-12-04" } },
    { commodity: { id: "cmd-rice", name: "Rice" }, market: { id: "mkt-song-main" }, record: { status: "PENDING", price: 10, unit: "kg", date: "2026-12-05" } },
  ];

  assert.deepEqual(marketPriceSummaries(quotes, rice), [
    { unit: "bag", price: 900, marketCount: 1, quoteCount: 1, latestDate: "2026-12-03" },
    { unit: "kg", price: 270, marketCount: 3, quoteCount: 4, latestDate: "2026-12-04" },
  ]);
  assert.deepEqual(marketPriceSummaries(quotes, rice, "mkt-girei-main"), [
    { unit: "kg", price: 110, marketCount: 1, quoteCount: 2, latestDate: "2026-12-02" },
  ]);
});
