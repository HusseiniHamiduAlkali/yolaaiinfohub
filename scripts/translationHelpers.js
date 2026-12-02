const fetch = require('node-fetch');

const LANGUAGE_LABELS = Object.freeze({
  ha: 'Hausa',
  ff: 'Fulfulde (Nigerian Fulfulde)',
  yo: 'Yoruba',
  ig: 'Igbo',
  pcm: 'Nigerian Pidgin',
  ar: 'Arabic',
  fr: 'French'
});

function parseLanguages(value) {
  if (!value) return Object.keys(LANGUAGE_LABELS);
  const languages = String(value).split(',').map(item => item.trim()).filter(Boolean);
  const invalid = languages.filter(language => !LANGUAGE_LABELS[language]);
  if (invalid.length) throw new Error('Unsupported language codes: ' + invalid.join(', '));
  return [...new Set(languages)];
}

function cleanJsonArray(value, expectedLength) {
  const text = String(value || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try {
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed) || parsed.length !== expectedLength) return null;
    const result = parsed.map(item => typeof item === 'string' ? item.trim() : '');
    return result.every(Boolean) ? result : null;
  } catch (_error) {
    return null;
  }
}

function safeTranslationError(error) {
  const message = String(error?.message || error || 'Translation request failed')
    .replace(/([?&]key=)[^\s&)]+/gi, '$1[redacted]');
  const safeError = new Error(message);
  safeError.retryable = Boolean(error?.retryable);
  return safeError;
}

async function requestTranslations(texts, language, { retries = 3 } = {}) {
  const apiKey = process.env.GEMINI_API_KEY || process.env.AI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY or AI_API_KEY is required');
  const target = LANGUAGE_LABELS[language];
  if (!target) throw new Error('Unsupported target language: ' + language);
  const model = process.env.GEMINI_DEFAULT_MODEL || process.env.DEFAULT_CHAT_MODEL || 'gemini-3.6-flash';
  const prompt = [
    `Translate each JSON array item from English to ${target}.`,
    'Return only a valid JSON array of translated strings in exactly the same order.',
    'Preserve official names, people names, numbers, units, dates, URLs, phone numbers, email addresses, and HTML-free punctuation when they should not be translated. Preserve every {{value}} placeholder exactly.',
    'Use natural, locally understandable language. Do not add explanations or markdown.',
    JSON.stringify(texts)
  ].join('\n\n');

  let lastError;
  for (let attempt = 0; attempt < retries; attempt += 1) {
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }] })
      });
      const raw = await response.text();
      let data = {};
      try { data = raw ? JSON.parse(raw) : {}; } catch (_error) {}
      if (!response.ok) {
        const message = data?.error?.message || `Gemini returned HTTP ${response.status}`;
        const error = new Error(message);
        error.retryable = response.status === 429 || response.status >= 500;
        throw error;
      }
      const output = data?.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('').trim();
      const translated = cleanJsonArray(output, texts.length);
      if (!translated) {
        const error = new Error('Gemini did not return a valid translation array');
        error.retryable = true;
        throw error;
      }
      return translated;
    } catch (error) {
      lastError = safeTranslationError(error);
      if (!lastError.retryable || attempt === retries - 1) break;
      await new Promise(resolve => setTimeout(resolve, 700 * (attempt + 1)));
    }
  }
  throw lastError || new Error('Translation request failed');
}

async function translateUniqueTexts(texts, language, { batchSize = 20, onProgress } = {}) {
  const unique = [...new Set(texts.map(text => String(text || '').trim()).filter(Boolean))];
  const translations = new Map();
  for (let index = 0; index < unique.length; index += batchSize) {
    const batch = unique.slice(index, index + batchSize);
    const result = await requestTranslations(batch, language);
    batch.forEach((source, itemIndex) => translations.set(source, result[itemIndex]));
    onProgress?.({ completed: Math.min(index + batch.length, unique.length), total: unique.length, language });
  }
  return translations;
}

module.exports = { LANGUAGE_LABELS, parseLanguages, requestTranslations, translateUniqueTexts, safeTranslationError };
