#!/usr/bin/env node

require('dotenv').config();

const fs = require('node:fs');
const path = require('node:path');
const mongoose = require('mongoose');
const CommunityContent = require('../server/communityContentModel');
const { resolveLegacyCommunityCategory } = require('../server/communityCategories');
const {
  extractCommunityInlineRecords,
  extractCommunityDetailRecords
} = require('./communityInlineRecords');

function isBlank(value) {
  if (value === undefined || value === null || value === '') return true;
  if (Array.isArray(value)) return value.length === 0;
  return Object.getPrototypeOf(value) === Object.prototype && Object.keys(value).length === 0;
}

function cloneValue(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

function mergeMissing(current, defaults) {
  if (defaults === undefined || defaults === null) return current;
  if (isBlank(current)) return cloneValue(defaults);
  if (Object.getPrototypeOf(current) !== Object.prototype || Object.getPrototypeOf(defaults) !== Object.prototype) {
    return current;
  }

  const merged = { ...current };
  Object.entries(defaults).forEach(([key, value]) => {
    merged[key] = Object.prototype.hasOwnProperty.call(merged, key)
      ? mergeMissing(merged[key], value)
      : cloneValue(value);
  });
  return merged;
}

function collectCommunityRecords(template) {
  const records = new Map(extractCommunityInlineRecords(template).map(record => [record.slug, record]));
  const detailRecords = extractCommunityDetailRecords();

  detailRecords.forEach(record => {
    const existing = records.get(record.slug);
    records.set(record.slug, existing ? mergeMissing(existing, record) : record);
  });

  return { records: Array.from(records.values()), detailRecords };
}

async function main() {
  const write = process.argv.includes('--write');
  const templatePath = path.join(__dirname, '../templates/community.html');
  const template = fs.readFileSync(templatePath, 'utf8');
  const { records, detailRecords } = collectCommunityRecords(template);
  const counts = records.reduce((result, record) => {
    result[record.category] = (result[record.category] || 0) + 1;
    return result;
  }, {});
  const detailCounts = detailRecords.reduce((result, record) => {
    result[record.category] = (result[record.category] || 0) + 1;
    return result;
  }, {});
  const detailSlugs = new Set(detailRecords.map(record => record.slug));

  if (!write) {
    console.log(JSON.stringify({
      mode: 'dry-run',
      total: records.length,
      detailRecords: detailRecords.length,
      categories: counts,
      detailCategories: detailCounts
    }, null, 2));
    return;
  }

  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required when using --write');

  await mongoose.connect(process.env.MONGO_URI);
  try {
    const legacyRecords = await CommunityContent.find({
      category: { $in: ['education-youth', 'environment-sanitation', 'agriculture-livelihoods', 'community-services', 'community'] }
    }).select('_id category contentType title excerpt body tags');
    const legacyUpdates = legacyRecords.map(record => {
      const legacyCategory = record.category;
      const category = resolveLegacyCommunityCategory(legacyCategory, record.toObject());
      if (!category) throw new Error(`Unable to migrate community category "${legacyCategory}" for record ${record._id}`);
      return {
        updateOne: {
          filter: { _id: record._id },
          update: {
            $set: { category },
            $addToSet: { tags: legacyCategory }
          }
        }
      };
    });
    if (legacyUpdates.length) await CommunityContent.bulkWrite(legacyUpdates);

    const existing = await CommunityContent.find({ slug: { $in: records.map(record => record.slug) } });
    const existingBySlug = new Map(existing.map(record => [record.slug, record.toObject()]));
    const imports = records.map(record => {
      const current = existingBySlug.get(record.slug);
      if (!current) {
        return {
          updateOne: {
            filter: { slug: record.slug },
            update: { $setOnInsert: record },
            upsert: true
          }
        };
      }

      const merged = mergeMissing(current, record);
      const needsDemoReview = detailSlugs.has(record.slug) && !(current.tags || []).includes('demo-seed');
      merged.category = record.category;
      merged.contentType = record.contentType;
      if (needsDemoReview) {
        merged.tags = [...new Set([...(merged.tags || []), 'demo-seed'])];
        merged.status = 'draft';
        merged.published = false;
        merged.featured = false;
        merged.headline = false;
      }
      delete merged._id;
      delete merged.createdAt;
      delete merged.updatedAt;
      if (!needsDemoReview) {
        delete merged.status;
        delete merged.published;
      }
      return {
        updateOne: {
          filter: { _id: current._id },
          update: { $set: merged },
          timestamps: false
        }
      };
    });
    const result = await CommunityContent.bulkWrite(imports);

    console.log(JSON.stringify({
      mode: 'write',
      total: records.length,
      detailRecords: detailRecords.length,
      categories: counts,
      imported: result.upsertedCount,
      updated: result.modifiedCount,
      alreadyPresent: records.length - result.upsertedCount - result.modifiedCount,
      legacyRecordsReclassified: legacyUpdates.length
    }, null, 2));
  } finally {
    await mongoose.disconnect();
  }
}

main().catch(error => {
  console.error('Community content import failed:', error.message);
  process.exitCode = 1;
});
