const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const taxonomy = require('../server/professionalTaxonomy');
const professionalImporter = require('../scripts/import-professionals');
const joinForm = fs.readFileSync(path.join(__dirname, '../components/serviinfo/servi-join.html'), 'utf8');

test('Servi imports all template categories with stable slugs and review-safe defaults', () => {
  const records = professionalImporter.parseCards();
  const slugs = records.map(function (record) { return record.slug; });
  const recordsByName = new Map(records.map(function (record) { return [record.displayName, record]; }));

  assert.ok(taxonomy.categories.includes('Real Estate'));
  assert.match(joinForm, /<option>Real Estate<\/option>/);
  assert.equal(new Set(slugs).size, slugs.length);
  assert.ok(recordsByName.has('Yola Dry Cleaning & Laundry'));
  assert.ok(recordsByName.has('Jimeta Barbing Salon'));
  assert.ok(recordsByName.has('Yola Property & Estate Agents'));
  assert.ok(recordsByName.has('Yola Property Management'));
  assert.ok(recordsByName.has('Yola Pest Control Services'));
  assert.equal(recordsByName.get('Yola Property & Estate Agents').slug, 'yola-property-and-estate-agents');
  assert.equal(recordsByName.get('Yola Property & Estate Agents').category, 'Real Estate');
  assert.ok(records.every(function (record) {
    return record.status === 'draft' && record.verificationStatus === 'unverified';
  }));
});

test('Servi importer preview separates existing listings from records to add', () => {
  const records = professionalImporter.parseCards();
  const existingSlug = records[0].slug;
  const preview = professionalImporter.summarize(records, [existingSlug]);

  assert.equal(preview.found, records.length);
  assert.ok(preview.existing.includes(existingSlug));
  assert.ok(!preview.missing.includes(existingSlug));
  assert.equal(preview.missing.length, records.length - 1);
  assert.deepEqual(preview.duplicateSlugs, []);
});

test('Servi importer writes only missing records and does not replace existing entries', async () => {
  const records = professionalImporter.parseCards().slice(0, 3);
  const existingSlug = records[0].slug;
  const writes = [];
  const model = {
    async updateOne(filter, update, options) {
      writes.push({ filter, update, options });
      return { upsertedCount: 1 };
    }
  };
  const result = await professionalImporter.importMissing(records, [existingSlug], model);

  assert.deepEqual(result.alreadyPresent, [existingSlug]);
  assert.deepEqual(result.inserted, records.slice(1).map(function (record) { return record.slug; }));
  assert.equal(writes.length, 2);
  writes.forEach(function (write) {
    assert.deepEqual(Object.keys(write.update), ['$setOnInsert']);
    assert.equal(write.options.upsert, true);
    assert.equal(write.update.$setOnInsert.status, 'draft');
    assert.equal(write.update.$setOnInsert.verificationStatus, 'unverified');
  });
});
