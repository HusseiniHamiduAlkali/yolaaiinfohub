const test = require("node:test");
const assert = require("node:assert/strict");
const wasteCategories = require("../components/ecoinfo/data/waste-categories.json").categories;
const { classifyEcoWaste, EcoClassificationError } = require("../server/ecoClassifier");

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

test("main API classifier sends text and images to Gemini and returns normalized AI results", async () => {
  const calls = [];
  const responseBody = {
    label: "PET plastic bottle",
    material: "Plastic (PET #1)",
    recyclable: true,
    biodegradable: false,
    hazardous: false,
    confidence: 0.9,
    steps: ["Empty it", "Rinse it", "Take it to a plastic buy-back hub"],
    reuse: [],
    dropOffMaterial: "plastic",
    alternatives: [],
  };
  const result = await classifyEcoWaste({
    body: {
      description: "An empty water bottle",
      context: "household",
      images: ["data:image/jpeg;base64,YWJj"],
    },
    apiKey: "test-key",
    model: "gemini-test",
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return {
        ok: true,
        text: async () => JSON.stringify({
          candidates: [{ content: { parts: [{ text: JSON.stringify(responseBody) }] } }],
        }),
      };
    },
  });

  assert.equal(result.label, "PET plastic bottle");
  assert.equal(result.engine, "ai");
  assert.match(calls[0].url, /models\/gemini-test:generateContent/);
  const payload = JSON.parse(calls[0].options.body);
  assert.match(payload.contents[0].parts[0].text, /An empty water bottle/);
  assert.deepEqual(payload.contents[0].parts[1].inline_data, {
    mime_type: "image/jpeg",
    data: "YWJj",
  });
});

test("main API classifier defaults to the same Gemini Flash model as normal chat", async () => {
  let requestUrl;
  await classifyEcoWaste({
    body: { description: "an empty bottle" },
    apiKey: "test-key",
    fetchImpl: async (url) => {
      requestUrl = url;
      return {
        ok: true,
        text: async () => JSON.stringify({
          candidates: [{
            content: {
              parts: [{
                text: JSON.stringify({
                  label: "PET plastic bottle",
                  material: "Plastic",
                  recyclable: true,
                  biodegradable: false,
                  hazardous: false,
                  confidence: 0.9,
                  steps: ["Empty it", "Rinse it", "Take it to a recycler"],
                }),
              }],
            },
          }],
        }),
      };
    },
  });

  assert.match(requestUrl, /models\/gemini-3\.6-flash:generateContent/);
});

test("main API retries temporary Gemini overloads and falls back to another model", async () => {
  const requestedModels = [];
  const result = await classifyEcoWaste({
    body: { description: "an empty bottle" },
    apiKey: "test-key",
    fetchImpl: async (url) => {
      requestedModels.push(url.match(/models\/([^:]+):/)[1]);
      if (requestedModels.length < 3) {
        return {
          ok: false,
          status: 503,
          text: async () => JSON.stringify({
            error: { message: "This model is currently experiencing high demand." },
          }),
        };
      }
      return {
        ok: true,
        text: async () => JSON.stringify({
          candidates: [{
            content: {
              parts: [{
                text: JSON.stringify({
                  label: "PET plastic bottle",
                  material: "Plastic",
                  recyclable: true,
                  biodegradable: false,
                  hazardous: false,
                  confidence: 0.9,
                  steps: ["Empty it", "Rinse it", "Take it to a recycler"],
                }),
              }],
            },
          }],
        }),
      };
    },
  });

  assert.deepEqual(requestedModels, [
    "gemini-3.6-flash",
    "gemini-3.6-flash",
    "gemini-3.5-flash",
  ]);
  assert.equal(result.engine, "ai");
  assert.equal(result.label, "PET plastic bottle");
});

test("main API classifier reports missing credentials and rejects invalid input", async () => {
  await assert.rejects(
    classifyEcoWaste({ body: { description: "plastic bottle" }, apiKey: "" }),
    (error) => error instanceof EcoClassificationError && error.status === 503,
  );
  await assert.rejects(
    classifyEcoWaste({ body: { images: ["not-an-image"] }, apiKey: "test-key" }),
    (error) => error instanceof EcoClassificationError && error.status === 400,
  );
});
