const test = require("node:test");
const assert = require("node:assert/strict");
const wasteCategories = require("../components/ecoinfo/data/waste-categories.json").categories;

async function loadClassifier() {
  return import("../components/ecoinfo/scripts/classification.mjs");
}

const categories = [
  {
    id: "pet-plastic",
    label: "PET plastic bottle",
    material: "Plastic (PET #1)",
    keywords: ["bottle", "pet", "water bottle", "plastic bottle"],
    recyclable: true,
    biodegradable: false,
    hazardous: false,
    steps: ["Empty it", "Rinse it", "Take it to a plastic buy-back hub"],
    reuse: [],
    dropOffMaterial: "plastic",
  },
  {
    id: "e-waste",
    label: "Electronic waste",
    material: "Mixed electronics",
    keywords: ["phone", "charger", "cable", "electronic"],
    recyclable: true,
    biodegradable: false,
    hazardous: true,
    steps: ["Keep it dry", "Do not break it", "Take it to an e-waste point"],
    reuse: [],
    dropOffMaterial: "e-waste",
  },
];

test("local classifier matches complete words, not substrings", async () => {
  const { scoreCategory, localClassify } = await loadClassifier();
  assert.equal(scoreCategory(categories[0], "a carpet"), 0);
  assert.equal(localClassify(categories, "a cracked phone charger").label, "Electronic waste");
  assert.equal(localClassify(categories, "a bottle of water").label, "PET plastic bottle");
});

test("local classifier declines unknown descriptions instead of guessing", async () => {
  const { localClassify } = await loadClassifier();
  assert.equal(localClassify(categories, "something from the kitchen"), null);
});

test("local knowledge base avoids ambiguous single-word matches", async () => {
  const { localClassify } = await loadClassifier();
  assert.equal(localClassify(wasteCategories, "a pet cat"), null);
  assert.equal(localClassify(wasteCategories, "can you help me"), null);
  assert.equal(localClassify(wasteCategories, "a plastic water bottle").label, "PET plastic bottle");
});

test("AI results are normalized and malformed responses are rejected", async () => {
  const { normalizeClassification } = await loadClassifier();
  const result = normalizeClassification({
    label: " Battery ",
    material: "Lithium",
    recyclable: true,
    biodegradable: false,
    hazardous: true,
    confidence: 90,
    steps: ["Keep it dry", "Cover the terminals", "Take it to an e-waste point"],
    alternatives: ["Power bank"],
  });

  assert.equal(result.label, "Battery");
  assert.equal(result.confidence, 0.9);
  assert.deepEqual(result.alternatives, ["Power bank"]);
  assert.equal(
    normalizeClassification({
      label: "Battery",
      material: "Lithium",
      recyclable: true,
      biodegradable: false,
      hazardous: true,
      confidence: null,
      steps: ["Keep it dry", "Cover the terminals", "Take it to an e-waste point"],
    }),
    null,
  );
  assert.equal(normalizeClassification({ label: "Unknown" }), null);
  assert.equal(
    normalizeClassification({
      label: "Battery",
      material: "Lithium",
      recyclable: true,
      biodegradable: false,
      hazardous: true,
      confidence: 0.9,
      steps: ["Keep it dry"],
    }),
    null,
  );
});
