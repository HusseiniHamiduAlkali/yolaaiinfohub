#!/usr/bin/env node

require('dotenv').config();

const fs = require('node:fs');
const path = require('node:path');
const mongoose = require('mongoose');
const CommunityContent = require('../server/communityContentModel');
const { resolveLegacyCommunityCategory } = require('../server/communityCategories');
const { extractCommunityInlineRecords } = require('./communityInlineRecords');

async function main() {
  const write = process.argv.includes('--write');
  const templatePath = path.join(__dirname, '../templates/community.html');
  const template = fs.readFileSync(templatePath, 'utf8');
  const records = extractCommunityInlineRecords(template);
  const counts = records.reduce((result, record) => {
    result[record.category] = (result[record.category] || 0) + 1;
    return result;
  }, {});

  if (!write) {
    console.log(JSON.stringify({ mode: 'dry-run', total: records.length, categories: counts }, null, 2));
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

    const imports = records.map(record => ({
      updateOne: {
        filter: { slug: record.slug },
        update: { $setOnInsert: record },
        upsert: true
      }
    }));
    const result = await CommunityContent.bulkWrite(imports);

    console.log(JSON.stringify({
      mode: 'write',
      total: records.length,
      categories: counts,
      imported: result.upsertedCount,
      alreadyPresent: records.length - result.upsertedCount,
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
