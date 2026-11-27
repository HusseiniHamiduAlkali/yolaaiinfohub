const assert = require('node:assert/strict');
const test = require('node:test');

const { assertCanPublish } = require('../server/professionalModeration');

test('professional listings can be published after verification', () => {
  assert.doesNotThrow(() => assertCanPublish('published', 'verified'));
});

test('professional listings cannot be published before verification', () => {
  assert.throws(
    () => assertCanPublish('published', 'unverified'),
    /Verify this professional before publishing the listing/
  );
  assert.throws(
    () => assertCanPublish('published', 'pending'),
    /Verify this professional before publishing the listing/
  );
});

test('non-published professional listings do not require verification', () => {
  assert.doesNotThrow(() => assertCanPublish('pending', 'unverified'));
  assert.doesNotThrow(() => assertCanPublish('draft', 'pending'));
});
