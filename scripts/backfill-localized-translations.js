#!/usr/bin/env node

// Generates missing language variants for migrated CommunityContent and
// ContentItem records. Existing editor-approved translations are never changed.
require('dotenv').config();

const mongoose = require('mongoose');
const ContentItem = require('../server/contentItemModel');
const CommunityContent = require('../server/communityContentModel');
const Professional = require('../server/professionalModel');
const { parseLanguages, translateUniqueTexts } = require('./translationHelpers');

const LANGUAGE_KEYS = new Set(['en', 'ha', 'ff', 'yo', 'ig', 'pcm', 'ar', 'fr']);

function isPlainObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value)
    && !(value instanceof Date) && Object.getPrototypeOf(value) === Object.prototype;
}

function isLocalizedText(value) {
  const keys = Object.keys(value || {});
  return isPlainObject(value) && typeof value.en === 'string' && value.en.trim()
    && keys.every(key => LANGUAGE_KEYS.has(key));
}

function collectMissingTranslations(value, path = '', results = []) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => collectMissingTranslations(item, `${path}.${index}`, results));
    return results;
  }
  if (!isPlainObject(value)) return results;
  if (isLocalizedText(value)) {
    results.push({ path, source: value.en.trim(), value });
    return results;
  }
  Object.entries(value).forEach(([key, item]) => {
    if (key === '_id') return;
    collectMissingTranslations(item, path ? `${path}.${key}` : key, results);
  });
  return results;
}

function parseArguments(argv) {
  const options = { write: argv.includes('--write'), languages: null };
  const languageArg = argv.find(value => value.startsWith('--languages='));
  options.languages = parseLanguages(languageArg && languageArg.split('=').slice(1).join('='));
  return options;
}

async function run() {
  const options = parseArguments(process.argv.slice(2));
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required');
  if (!process.env.GEMINI_API_KEY && !process.env.AI_API_KEY) throw new Error('GEMINI_API_KEY or AI_API_KEY is required');
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  try {
    const [community, content, professionals] = await Promise.all([
      CommunityContent.find({}).lean(),
      ContentItem.find({}).lean(),
      Professional.find({}).lean()
    ]);
    const records = [
      ...community.map(record => ({ collection: 'community', model: CommunityContent, record })),
      ...content.map(record => ({ collection: 'content', model: ContentItem, record })),
      ...professionals.map(record => ({ collection: 'professional', model: Professional, record }))
    ].map(entry => ({ ...entry, fields: collectMissingTranslations(entry.record) }))
      .filter(entry => entry.fields.length);

    const summary = { mode: options.write ? 'write' : 'dry-run', records: records.length, languages: {}, writes: 0 };
    for (const language of options.languages) {
      const missing = records.flatMap(entry => entry.fields
        .filter(field => !String(field.value[language] || '').trim())
        .map(field => field.source));
      const uniqueMissing = [...new Set(missing)];
      summary.languages[language] = { fields: missing.length, uniqueSourceTexts: uniqueMissing.length };
      if (!options.write || !uniqueMissing.length) continue;
      console.log(`Translating ${uniqueMissing.length} unique strings to ${language}...`);
      const translations = await translateUniqueTexts(uniqueMissing, language, {
        onProgress: progress => console.log(`  ${progress.language}: ${progress.completed}/${progress.total}`)
      });
      const operations = { community: [], content: [], professional: [] };
      for (const entry of records) {
        const set = {};
        entry.fields.forEach(field => {
          if (!String(field.value[language] || '').trim()) {
            const translated = translations.get(field.source);
            if (translated) set[`${field.path}.${language}`] = translated;
          }
        });
        if (Object.keys(set).length) {
          operations[entry.collection].push({ updateOne: { filter: { _id: entry.record._id }, update: { $set: set } } });
          summary.writes += Object.keys(set).length;
        }
      }
      if (operations.community.length) await CommunityContent.bulkWrite(operations.community, { ordered: false });
      if (operations.content.length) await ContentItem.bulkWrite(operations.content, { ordered: false });
      if (operations.professional.length) await Professional.bulkWrite(operations.professional, { ordered: false });
    }
    console.log(JSON.stringify(summary, null, 2));
  } finally {
    await mongoose.disconnect();
  }
}

run().catch(error => {
  console.error('Localized content translation failed:', error.message);
  process.exitCode = 1;
});
