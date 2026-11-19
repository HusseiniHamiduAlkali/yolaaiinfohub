const fetch = require('node-fetch');

const SYSTEM_PROMPT = `You are a waste-management expert advising residents of Yola, Adamawa State, Nigeria.
Classify the item described and/or shown. Available local facilities: plastic buy-back hub, e-waste point,
scrap metal yard, glass depot, community compost site, paper recycler, textile reuse point, hazardous waste intake.
Reply ONLY with JSON of this exact shape:
{"label":string,"material":string,"recyclable":boolean,"biodegradable":boolean,"hazardous":boolean,
"confidence":number,"steps":string[],"reuse":string[],"dropOffMaterial":string,"alternatives":string[]}
Steps must be 3-5 short, concrete, locally realistic actions. Never advise burning waste.`;

class EcoClassificationError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'EcoClassificationError';
    this.status = status;
  }
}

function validateInput(body = {}) {
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const context = typeof body.context === 'string' ? body.context.trim() : '';
  const images = body.images === undefined ? [] : body.images;
  const imageDataSize = Array.isArray(images)
    ? images.reduce((total, image) => total + (typeof image === 'string' ? image.length : 0), 0)
    : 0;

  if (description.length > 4000 || context.length > 500) {
    throw new EcoClassificationError(400, 'Description or context is too long');
  }
  if (
    !Array.isArray(images) ||
    images.length > 3 ||
    imageDataSize > 10_000_000 ||
    images.some((image) =>
      typeof image !== 'string' ||
      image.length > 4_000_000 ||
      !/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(image)
    )
  ) {
    throw new EcoClassificationError(400, 'Provide up to three valid image files');
  }
  if (!description && images.length === 0) {
    throw new EcoClassificationError(400, 'Describe the item or upload a photo');
  }

  return { description, context, images };
}

async function classifyEcoWaste({
  body,
  apiKey = process.env.GEMINI_API_KEY || process.env.AI_API_KEY,
  model = process.env.GEMINI_CLASSIFY_MODEL || 'gemini-3.6-flash',
  fallbackModel = process.env.GEMINI_CLASSIFY_FALLBACK_MODEL || 'gemini-3.5-flash',
  fetchImpl = fetch,
}) {
  const input = validateInput(body);
  if (!apiKey) {
    throw new EcoClassificationError(503, 'No AI key configured on the server');
  }

  const parts = [{
    text: `${SYSTEM_PROMPT}\n\nItem: ${input.description || '(photo only)'}\nSource: ${input.context}`,
  }];
  for (const image of input.images) {
    const [metadata, data] = image.split(',');
    parts.push({
      inline_data: {
        mime_type: metadata.slice(5).split(';')[0],
        data,
      },
    });
  }

  const models = [...new Set([model, fallbackModel].filter(Boolean))];
  let data;
  let lastProviderError;
  for (const candidateModel of models) {
    let succeeded = false;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 18_000);
      let response;
      try {
        response = await fetchImpl(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(candidateModel)}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts }],
              generationConfig: { responseMimeType: 'application/json' },
            }),
            signal: controller.signal,
          },
        );
      } catch (error) {
        clearTimeout(timeout);
        if (error.name === 'AbortError') {
          throw new EcoClassificationError(502, 'The AI classification service timed out. Please try again.');
        }
        throw new EcoClassificationError(502, 'Could not reach the AI classification service. Please try again.');
      } finally {
        clearTimeout(timeout);
      }

      const responseText = await response.text();
      try {
        data = responseText ? JSON.parse(responseText) : null;
      } catch {
        data = null;
      }
      if (response.ok) {
        succeeded = true;
        lastProviderError = null;
        break;
      }

      const providerMessage = data?.error?.message;
      lastProviderError = providerMessage
        ? `AI classification failed: ${providerMessage}`
        : `AI classification service returned ${response.status}.`;
      const temporaryFailure = [429, 500, 502, 503, 504].includes(response.status);
      if (!temporaryFailure) {
        throw new EcoClassificationError(502, `${lastProviderError} Please try again.`);
      }
      if (attempt === 1) break;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    if (succeeded) break;
    if (lastProviderError && candidateModel !== models[models.length - 1]) {
      lastProviderError = `${lastProviderError} Retrying with ${models[models.indexOf(candidateModel) + 1]}.`;
    }
  }
  if (lastProviderError) {
    throw new EcoClassificationError(502, `${lastProviderError} Please try again shortly.`);
  }

  const candidateText = data?.candidates?.[0]?.content?.parts
    ?.map((part) => typeof part?.text === 'string' ? part.text : '')
    .join('')
    .trim();
  if (!candidateText) {
    throw new EcoClassificationError(502, 'The AI service returned no classification. Please try again.');
  }

  let classification;
  try {
    classification = JSON.parse(candidateText);
  } catch {
    throw new EcoClassificationError(502, 'The AI service returned an unreadable classification. Please try again.');
  }

  const { normalizeClassification } = await import('../components/ecoinfo/scripts/classification.mjs');
  const normalized = normalizeClassification(classification);
  if (!normalized) {
    throw new EcoClassificationError(502, 'The AI service returned an invalid classification. Please try again.');
  }
  return { ...normalized, engine: 'ai' };
}

module.exports = { classifyEcoWaste, EcoClassificationError };
