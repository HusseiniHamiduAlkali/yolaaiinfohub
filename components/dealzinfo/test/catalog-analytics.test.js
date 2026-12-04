import assert from "node:assert/strict";
import test from "node:test";

import { CATALOG_CATEGORIES, CATALOG_COMMODITIES } from "../catalog-data.js";
import { compareAcrossMarkets, trendSeries } from "../public/js/shared/analytics.js";
import * as seedData from "../server/seed-data.js";

test("catalogue seed has unique commodity identifiers and names", () => {
  const ids = CATALOG_COMMODITIES.map((commodity) => commodity.id);
  const names = CATALOG_COMMODITIES.map((commodity) => commodity.name.toLocaleLowerCase("en"));

  assert.equal(CATALOG_CATEGORIES.length, 15);
  assert.ok(CATALOG_COMMODITIES.length >= 200);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(names).size, names.length);
});

test("seed data does not generate prices or preload price submissions", () => {
  assert.equal("buildPriceHistory" in seedData, false);
  assert.equal(seedData.SUBMISSIONS.some((submission) => submission.kind === "price"), false);
});

const quotes = [
  { commodity: { id: "rice" }, market: { id: "one", catalogueManaged: true }, record: { unit: "kg", variety: "Red", price: 10, date: "2026-06-08", status: "VERIFIED" }, priceType: "retail", staleDays: 2 },
  { commodity: { id: "rice" }, market: { id: "two", catalogueManaged: true }, record: { unit: "kg", variety: "Red", price: 12, date: "2026-06-09", status: "VERIFIED" }, priceType: "retail", staleDays: 1 },
  { commodity: { id: "rice" }, market: { id: "two", catalogueManaged: true }, record: { unit: "kg", variety: "White", price: 7, date: "2026-06-01", status: "VERIFIED" }, priceType: "wholesale", staleDays: 9 },
  { commodity: { id: "rice" }, market: { id: "one", catalogueManaged: true }, record: { unit: "kg", variety: "White", price: 8, date: "2026-06-10", status: "VERIFIED" }, priceType: "wholesale", staleDays: 0 },
];

test("comparison uses the most recent matching dimensions when filters are partial", () => {
  const result = compareAcrossMarkets(quotes, "rice", { unit: "kg" });

  assert.equal(result.variety, "White");
  assert.equal(result.priceType, "wholesale");
  assert.equal(result.rows.length, 2);
  assert.deepEqual(result.rows.map((row) => row.record.price), [7, 8]);
});

test("trend series keeps the latest matching variety and price type for a selected unit", () => {
  const state = {
    prices: [
      ...quotes.map((quote) => ({
        ...quote.record,
        commodityId: "rice",
        marketId: quote.market.id,
        priceType: quote.priceType,
      })),
      { commodityId: "rice", marketId: "one", unit: "kg", variety: "White", price: 99, date: "2026-06-11", status: "VERIFIED", priceType: "wholesale" },
    ],
  };
  const points = trendSeries(state, "rice", "all", 30, new Date("2026-06-10T12:00:00.000Z"), { unit: "kg" });

  assert.deepEqual(points.map((point) => point.price), [7, 8]);
});
