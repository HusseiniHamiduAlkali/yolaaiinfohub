require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Professional = require('../server/professionalModel');
const { categories, normalizeArea, slugify } = require('../server/professionalTaxonomy');

const template = fs.readFileSync(path.join(__dirname, '..', 'templates', 'servi.html'), 'utf8');
const write = process.argv.includes('--write');

function attribute(block, name) {
  const match = block.match(new RegExp('data-' + name + '="([^"]*)"', 'i'));
  return match ? match[1].trim() : '';
}

function content(block, selector) {
  const match = block.match(new RegExp('<' + selector + '[^>]*>([\\s\\S]*?)<\\/' + selector + '>', 'i'));
  return match ? match[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : '';
}

function parseCards() {
  const cards = [];
  const slugCounts = new Map();
  const cardPattern = /<article\s+class="pro-card[^"]*"[\s\S]*?<\/article>/gi;
  let match;
  while ((match = cardPattern.exec(template))) {
    const block = match[0];
    const displayName = attribute(block, 'name') || content(block, 'h3');
    const category = attribute(block, 'category');
    if (!displayName || !categories.includes(category)) continue;
    const phoneMatch = block.match(/href="tel:([^"?]+)"/i);
    const phone = phoneMatch ? phoneMatch[1] : '';
    const priceMatch = block.match(/fa-naira-sign[^>]*><\/i>\s*([^<]+)/i);
    const priceLabel = priceMatch ? priceMatch[1].replace(/\s+/g, ' ').trim() : '';
    const hasPlaceholderContact = !phone || /8000000000/.test(phone);
    const baseSlug = slugify(displayName);
    const count = (slugCounts.get(baseSlug) || 0) + 1;
    slugCounts.set(baseSlug, count);
    const slug = count === 1 ? baseSlug : `${baseSlug}-${count}`;
    cards.push({
      slug, displayName, profession: attribute(block, 'role') || content(block, 'p'),
      category, serviceTags: attribute(block, 'tags').split(',').map(value => value.trim()).filter(Boolean),
      areas: [normalizeArea(attribute(block, 'area') || 'All of Yola')], yearsExperience: Number(attribute(block, 'exp')) || 0,
      pricing: { label: priceLabel }, availability: attribute(block, 'open') === 'true' ? 'available' : 'busy',
      image: (block.match(/<img[^>]+src="([^"]+)"/i) || [])[1] || '',
      contact: { phone }, ratingAverage: Number(attribute(block, 'rating')) || 0, reviewCount: Number(attribute(block, 'reviews')) || 0,
      verificationStatus: 'unverified',
      status: 'draft',
      legacySource: hasPlaceholderContact ? 'templates/servi.html (placeholder contact data)' : 'templates/servi.html'
    });
  }
  return cards;
}

function summarize(records, existingSlugs) {
  const counts = {};
  const occurrences = new Map();
  records.forEach(function (record) {
    counts[record.category] = (counts[record.category] || 0) + 1;
    occurrences.set(record.slug, (occurrences.get(record.slug) || 0) + 1);
  });
  const existing = existingSlugs == null ? null : Array.from(new Set(existingSlugs));
  const existingSet = existing == null ? null : new Set(existing);
  const result = {
    found: records.length,
    draft: records.filter(function (record) { return record.status === 'draft'; }).length,
    unverified: records.filter(function (record) { return record.verificationStatus === 'unverified'; }).length,
    counts,
    duplicateSlugs: Array.from(occurrences.entries()).filter(function (entry) { return entry[1] > 1; }).map(function (entry) { return entry[0]; })
  };
  if (existingSet) {
    result.existing = records.filter(function (record) { return existingSet.has(record.slug); }).map(function (record) { return record.slug; });
    result.missing = records.filter(function (record) { return !existingSet.has(record.slug); }).map(function (record) { return record.slug; });
  }
  return result;
}

async function findExistingSlugs(records, model) {
  const Model = model || Professional;
  const matches = await Model.find({ slug: { $in: records.map(function (record) { return record.slug; }) } })
    .select('slug')
    .lean();
  return matches.map(function (record) { return record.slug; });
}

async function importMissing(records, existingSlugs, model) {
  const Model = model || Professional;
  const existing = new Set(existingSlugs || []);
  const result = { inserted: [], alreadyPresent: [] };
  for (const record of records) {
    if (existing.has(record.slug)) {
      result.alreadyPresent.push(record.slug);
      continue;
    }
    const writeResult = await Model.updateOne(
      { slug: record.slug },
      { $setOnInsert: record },
      { upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    if (writeResult.upsertedCount) result.inserted.push(record.slug);
    else result.alreadyPresent.push(record.slug);
  }
  return result;
}

async function main() {
  const records = parseCards();
  const summary = summarize(records);
  if (summary.duplicateSlugs.length) throw new Error('Duplicate professional slugs: ' + summary.duplicateSlugs.join(', '));
  if (write && !process.env.MONGO_URI) throw new Error('MONGO_URI is required when using --write');
  if (!process.env.MONGO_URI) {
    console.log(JSON.stringify({ mode: 'dry-run', databaseChecked: false, ...summary }, null, 2));
    return;
  }
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  const existingSlugs = await findExistingSlugs(records);
  const preview = summarize(records, existingSlugs);
  console.log(JSON.stringify({ mode: write ? 'write' : 'dry-run', databaseChecked: true, ...preview }, null, 2));
  if (write) {
    const result = await importMissing(records, existingSlugs);
    console.log(JSON.stringify({ inserted: result.inserted.length, alreadyPresent: result.alreadyPresent.length }, null, 2));
  }
  await mongoose.disconnect();
}

if (require.main === module) {
  main().catch(async error => {
    console.error(error.message);
    if (mongoose.connection.readyState) await mongoose.disconnect();
    process.exitCode = 1;
  });
}

module.exports = { parseCards, summarize, findExistingSlugs, importMissing };