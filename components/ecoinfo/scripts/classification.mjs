function normalizeText(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function scoreCategory(category, text) {
  const normalizedText = normalizeText(text);
  if (!normalizedText || !category || !Array.isArray(category.keywords)) return 0;

  const haystack = ` ${normalizedText} `;
  let score = 0;
  for (const keyword of category.keywords) {
    const phrase = normalizeText(keyword);
    if (phrase && haystack.includes(` ${phrase} `)) {
      score += phrase.split(" ").length * 2 + 1;
    }
  }

  const label = normalizeText(category.label);
  if (label && haystack.includes(` ${label} `)) score += 4;
  return score;
}

function toResult(category, confidence) {
  return {
    label: category.label,
    material: category.material,
    recyclable: category.recyclable,
    biodegradable: category.biodegradable,
    hazardous: category.hazardous,
    confidence,
    steps: category.steps,
    reuse: category.reuse,
    dropOffMaterial: category.dropOffMaterial,
  };
}

export function localClassify(categories, text) {
  if (!Array.isArray(categories) || !categories.length) return null;

  const ranked = categories
    .map((category) => ({ category, score: scoreCategory(category, text) }))
    .sort((a, b) => b.score - a.score);
  const best = ranked[0];
  if (!best || best.score === 0) return null;

  const margin = best.score - (ranked[1]?.score || 0);
  const confidence = Math.min(
    0.88,
    0.4 + Math.min(best.score, 8) * 0.035 + Math.min(margin, 5) * 0.035,
  );
  const alternatives = ranked
    .slice(1, 3)
    .filter((entry) => entry.score > 0)
    .map((entry) => entry.category.label);

  return {
    ...toResult(best.category, confidence),
    alternatives,
    engine: "local",
  };
}

function stringList(value, maxLength) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item) => typeof item === "string")
    .map((item) => item.trim().slice(0, maxLength))
    .filter(Boolean)
    .slice(0, 5);
}

export function normalizeClassification(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  if (
    typeof value.label !== "string" ||
    !value.label.trim() ||
    typeof value.material !== "string" ||
    !value.material.trim() ||
    typeof value.recyclable !== "boolean" ||
    typeof value.biodegradable !== "boolean" ||
    typeof value.hazardous !== "boolean" ||
    !Array.isArray(value.steps)
  ) {
    return null;
  }

  const steps = stringList(value.steps, 400);
  if (steps.length < 3) return null;

  let confidence = value.confidence;
  if (!Number.isFinite(confidence) || confidence < 0) return null;
  if (confidence > 1 && confidence <= 100) confidence /= 100;
  if (confidence > 1) return null;

  return {
    label: value.label.trim().slice(0, 120),
    material: value.material.trim().slice(0, 160),
    recyclable: value.recyclable,
    biodegradable: value.biodegradable,
    hazardous: value.hazardous,
    confidence,
    steps: steps.slice(0, 5),
    reuse: stringList(value.reuse, 300),
    dropOffMaterial:
      typeof value.dropOffMaterial === "string" ? value.dropOffMaterial.trim().slice(0, 120) : "",
    alternatives: stringList(value.alternatives, 120),
  };
}
