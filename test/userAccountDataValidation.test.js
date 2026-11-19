const test = require('node:test');
const assert = require('node:assert/strict');
const { validateAccountDataValue } = require('../server/userAccountDataValidation');

test('account data accepts known personal history and preference keys', () => {
  assert.equal(validateAccountDataValue('eco_classify_history', [{ label: 'PET bottle' }]), null);
  assert.equal(validateAccountDataValue('ai_chat_threads', []), null);
  assert.equal(validateAccountDataValue('app_theme', 'dark'), null);
});

test('account data rejects unknown keys and values larger than the storage limit', () => {
  assert.equal(validateAccountDataValue('password', 'must not be stored'), 'Unsupported account data key.');
  assert.equal(validateAccountDataValue('eco_classify_history', undefined), 'Account data value is required.');
  assert.equal(
    validateAccountDataValue('ai_chat_threads', 'x'.repeat(6 * 1024 * 1024)),
    'Account data value exceeds the 6 MB limit.',
  );
});
