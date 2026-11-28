#!/usr/bin/env node

// Converts only safe, user-facing legacy strings to `{ en: value }`. Run with
// --write after backing up MongoDB; dry-run is the default.
require('dotenv').config();

const mongoose = require('mongoose');
const ContentItem = require('../server/contentItemModel');
const CommunityContent = require('../server/communityContentModel');

const LANGUAGE_KEYS = new Set(['en', 'ha', 'ff', 'yo', 'ig', 'pcm', 'ar', 'fr']);

function localize(value) {
  if (typeof value === 'string' && value.trim()) return { en: value.trim() };
  return value;
}

function needsLocalization(value) {
  return typeof value === 'string' && value.trim();
}

function communityUpdate(record) {
  const raw = record.toObject();
  const set = {};
  ['title', 'excerpt', 'summary', 'body'].forEach(field => {
    if (needsLocalization(raw[field])) set[field] = localize(raw[field]);
  });
  if (needsLocalization(raw.image?.alt)) set['image.alt'] = localize(raw.image.alt);
  if (needsLocalization(raw.image?.caption)) set['image.caption'] = localize(raw.image.caption);
  (raw.gallery || []).forEach((image, index) => {
    if (needsLocalization(image.alt)) set[`gallery.${index}.alt`] = localize(image.alt);
    if (needsLocalization(image.caption)) set[`gallery.${index}.caption`] = localize(image.caption);
  });
  (raw.links || []).forEach((link, index) => {
    if (needsLocalization(link.label)) set[`links.${index}.label`] = localize(link.label);
  });
  return set;
}

function contentUpdate(record) {
  const raw = record.toObject();
  const set = {};
  ['title', 'summary', 'tagline'].forEach(field => {
    if (needsLocalization(raw[field])) set[field] = localize(raw[field]);
  });
  (raw.sections || []).forEach((section, index) => {
    if (needsLocalization(section.heading)) set[`sections.${index}.heading`] = localize(section.heading);
    if (needsLocalization(section.body)) set[`sections.${index}.body`] = localize(section.body);
    (section.items || []).forEach((item, itemIndex) => {
      if (needsLocalization(item)) set[`sections.${index}.items.${itemIndex}`] = localize(item);
    });
  });
  return set;
}

async function run() {
  const write = process.argv.includes('--write');
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required');
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  try {
    const [community, content] = await Promise.all([CommunityContent.find({}), ContentItem.find({})]);
    const operations = [
      ...community.map(record => ({ collection: 'community', id: record._id, set: communityUpdate(record) })),
      ...content.map(record => ({ collection: 'content', id: record._id, set: contentUpdate(record) }))
    ].filter(operation => Object.keys(operation.set).length);
    if (write) {
      await Promise.all([
        CommunityContent.bulkWrite(operations.filter(x => x.collection === 'community').map(x => ({ updateOne: { filter: { _id: x.id }, update: { $set: x.set } } }))),
        ContentItem.bulkWrite(operations.filter(x => x.collection === 'content').map(x => ({ updateOne: { filter: { _id: x.id }, update: { $set: x.set } } })))
      ]);
    }
    console.log(JSON.stringify({ mode: write ? 'write' : 'dry-run', recordsNeedingMigration: operations.length }, null, 2));
  } finally {
    await mongoose.disconnect();
  }
}

run().catch(error => {
  console.error('Localized-content migration failed:', error.message);
  process.exitCode = 1;
});
