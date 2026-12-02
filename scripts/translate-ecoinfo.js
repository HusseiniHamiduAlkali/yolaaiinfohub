#!/usr/bin/env node

// Builds the checked-in catalogue used by EcoInfo's inline and
// JavaScript-rendered interface. It deliberately collects only UI text from
// the EcoInfo template, pages, modules, and bundled content data; it never
// sends account data, reports, photos, or user-entered text for translation.
require('dotenv').config();

const fs = require('node:fs');
const path = require('node:path');
const { parseLanguages, translateUniqueTexts } = require('./translationHelpers');

const root = path.join(__dirname, '..');
const outputFile = path.join(__dirname, 'ecoinfoTranslations.js');
const htmlAttributeNames = ['placeholder', 'title', 'aria-label', 'alt'];

function normalize(value) {
  return String(value || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function isTranslatable(value) {
  const text = normalize(value);
  if (text.length < 2 || text.length > 500 || !/[\p{L}]/u.test(text)) return false;
  if (text === '{{value}}' || text.replace(/["'{}\s]/g, '') === 'value') return false;
  if (/\$\{(?!\{value\}\})/.test(text)) return false;
  if (/^[&?#./):;,]/.test(text)) return false;
  if (/^(?:https?:|\/|\.\/|\.\.\/|#|data:|[\w-]+\.(?:js|json|html|css|svg|png|jpg|jpeg|webp))$/i.test(text)) return false;
  if (/^(?:[#.][\w-]+|[\w-]+\s*(?:[>+~]\s*[#.\w-]+)+)$/i.test(text)) return false;
  if (/^(?:GET|POST|PUT|PATCH|DELETE|application\/json|text\/calendar)$/i.test(text)) return false;
  if (/^[\w.$#:[\]()>+=|&*/\\-]+$/u.test(text) && !/^[A-Z][A-Za-z]+(?: [A-Za-z]+)*$/.test(text)) return false;
  return !/^(?:undefined|null|true|false|ok|err|loading|none|hidden|button|submit|reset|click|change)$/i.test(text);
}

function add(values, value) {
  const text = normalize(value);
  if (isTranslatable(text)) values.add(text);
}

function walk(directory, files = []) {
  if (!fs.existsSync(directory)) return files;
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    // The nested server only contains API/storage implementation and test
    // fixtures. Its text never reaches an EcoInfo visitor, so it must not
    // become part of this client-side catalogue.
    if (entry.isDirectory() && entry.name !== 'server') walk(target, files);
    else if (entry.isFile() && /\.(?:html|js|json)$/i.test(entry.name)) files.push(target);
  }
  return files;
}

function findOpeningTag(source, index) {
  const start = source.lastIndexOf('<', index);
  const end = source.indexOf('>', start);
  return start === -1 || end === -1 ? '' : source.slice(start, end + 1);
}

function collectHtml(source, values) {
  const safe = source
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
  const matcher = />\s*([^<>]+?)\s*</g;
  let match;
  while ((match = matcher.exec(safe))) {
    const openingTag = findOpeningTag(safe, match.index);
    if (/\b(?:class|style)\s*=/.test(openingTag) && !/[\p{L}]/u.test(match[1])) continue;
    add(values, match[1]);
  }
  const tags = safe.match(/<[^>]+>/g) || [];
  for (const tag of tags) {
    for (const attribute of htmlAttributeNames) {
      const attributeMatcher = new RegExp(`\\b${attribute}="([^"]+)"|\\b${attribute}='([^']+)'`, 'gi');
      let attributeMatch;
      while ((attributeMatch = attributeMatcher.exec(tag))) add(values, attributeMatch[1] || attributeMatch[2]);
    }
  }
}

function collectJson(value, values) {
  if (typeof value === 'string') return add(values, value);
  if (Array.isArray(value)) return value.forEach(item => collectJson(item, values));
  if (value && typeof value === 'object') Object.values(value).forEach(item => collectJson(item, values));
}

function templateWithTokens(value) {
  let result = '';
  for (let index = 0; index < value.length; index += 1) {
    if (value[index] !== '$' || value[index + 1] !== '{') {
      result += value[index];
      continue;
    }
    let depth = 1;
    index += 2;
    while (index < value.length && depth) {
      if (value[index] === '{') depth += 1;
      if (value[index] === '}') depth -= 1;
      index += 1;
    }
    result += '{{value}}';
    index -= 1;
  }
  return result;
}

function isRegexStart(source, index) {
  let cursor = index - 1;
  while (cursor >= 0 && /\s/.test(source[cursor])) cursor -= 1;
  if (cursor < 0 || '([{:;,=!?&|+-*%^~<>'.includes(source[cursor])) return true;
  const word = source.slice(0, cursor + 1).match(/([A-Za-z]+)$/)?.[1];
  return ['return', 'case', 'throw', 'else', 'do', 'typeof', 'void', 'delete', 'in', 'of', 'yield', 'await'].includes(word);
}

function skipRegexLiteral(source, index) {
  let inCharacterClass = false;
  for (let cursor = index + 1; cursor < source.length; cursor += 1) {
    if (source[cursor] === '\\') { cursor += 1; continue; }
    if (source[cursor] === '[') inCharacterClass = true;
    if (source[cursor] === ']') inCharacterClass = false;
    if (source[cursor] === '/' && !inCharacterClass) {
      while (/[a-z]/i.test(source[cursor + 1] || '')) cursor += 1;
      return cursor;
    }
    if (/\r|\n/.test(source[cursor])) return cursor;
  }
  return source.length;
}

// This is intentionally conservative rather than a full JavaScript parser.
// It picks up human-facing string and template literals, including templates
// with values represented as {{value}} so the browser can localize them later.
function collectJavaScript(source, values) {
  for (let index = 0; index < source.length; index += 1) {
    if (source[index] === '/' && source[index + 1] === '/') {
      index = source.indexOf('\n', index + 2);
      if (index === -1) return;
      continue;
    }
    if (source[index] === '/' && source[index + 1] === '*') {
      const end = source.indexOf('*/', index + 2);
      index = end === -1 ? source.length : end + 1;
      continue;
    }
    if (source[index] === '/' && isRegexStart(source, index)) {
      index = skipRegexLiteral(source, index);
      continue;
    }
    const quote = source[index];
    if (quote !== "'" && quote !== '"' && quote !== '`') continue;
    let text = '';
    let escaped = false;
    let cursor = index + 1;
    for (; cursor < source.length; cursor += 1) {
      const char = source[cursor];
      if (escaped) {
        text += char === 'n' ? ' ' : char;
        escaped = false;
        continue;
      }
      if (char === '\\') {
        escaped = true;
        continue;
      }
      if (char === quote) break;
      text += char;
    }
    if (cursor >= source.length) continue;
    index = cursor;
    const candidate = quote === '`' ? templateWithTokens(text) : text;
    if (candidate.includes('<')) collectHtml(candidate, values);
    else add(values, candidate);
  }
}

function readCatalogue() {
  if (!fs.existsSync(outputFile)) return {};
  const source = fs.readFileSync(outputFile, 'utf8');
  const match = source.match(/window\.YolaEcoTranslations\s*=\s*([^;]+);/);
  if (!match) return {};
  try { return JSON.parse(match[1]); } catch (_error) { return {}; }
}

function writeCatalogue(catalogue) {
  const json = JSON.stringify(catalogue, null, 2).replace(/</g, '\\u003c');
  fs.writeFileSync(outputFile, [
    '// Generated by `npm run translate-ecoinfo:write`; do not edit by hand.',
    '// It contains only EcoInfo UI copy and safe `{{value}}` display patterns.',
    `window.YolaEcoTranslations = ${json};`,
    ''
  ].join('\n'));
}

function collectSourceTexts() {
  const values = new Set();
  const files = [
    path.join(root, 'templates', 'eco.html'),
    path.join(root, 'components', 'ecoinfo.js'),
    ...walk(path.join(root, 'components', 'ecoinfo'))
  ].filter(file => fs.existsSync(file));
  for (const file of files) {
    const source = fs.readFileSync(file, 'utf8');
    if (file.endsWith('.html')) collectHtml(source, values);
    else if (file.endsWith('.json')) {
      try { collectJson(JSON.parse(source), values); } catch (_error) {}
    } else collectJavaScript(source, values);
  }
  return { files: files.length, values: [...values].sort() };
}

async function run() {
  const write = process.argv.includes('--write');
  const languageArg = process.argv.find(value => value.startsWith('--languages='));
  const languages = parseLanguages(languageArg && languageArg.split('=').slice(1).join('='));
  if (write && !process.env.GEMINI_API_KEY && !process.env.AI_API_KEY) {
    throw new Error('GEMINI_API_KEY or AI_API_KEY is required when using --write');
  }

  const { files, values } = collectSourceTexts();
  if (process.argv.includes('--list')) {
    console.log(values.join('\n'));
    return;
  }
  const catalogue = readCatalogue();
  const summary = { mode: write ? 'write' : 'dry-run', files, sourceTexts: values.length, languages: {}, writes: 0 };
  for (const language of languages) {
    const missing = values.filter(source => !String(catalogue[source]?.[language] || '').trim());
    summary.languages[language] = { missing: missing.length };
    if (!write || !missing.length) continue;
    console.log(`Translating ${missing.length} EcoInfo UI strings to ${language}...`);
    try {
      for (let index = 0; index < missing.length; index += 20) {
        const batch = missing.slice(index, index + 20);
        const translations = await translateUniqueTexts(batch, language);
        batch.forEach(source => {
          const translated = translations.get(source);
          if (!translated) return;
          catalogue[source] = { ...(catalogue[source] || {}), [language]: translated };
          summary.writes += 1;
        });
        writeCatalogue(catalogue);
        console.log(`  ${language}: ${Math.min(index + batch.length, missing.length)}/${missing.length}`);
      }
    } catch (error) {
      // Keep previously generated languages on disk. A later retry resumes
      // from the first still-missing source string for this locale.
      summary.languages[language].error = error.message;
      console.error(`Translation to ${language} stopped: ${error.message}`);
    }
  }
  if (write) writeCatalogue(catalogue);
  console.log(JSON.stringify(summary, null, 2));
}

run().catch(error => {
  console.error('EcoInfo translation generation failed:', error.message);
  process.exitCode = 1;
});
