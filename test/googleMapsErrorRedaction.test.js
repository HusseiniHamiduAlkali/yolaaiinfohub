'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const loaderSource = fs.readFileSync(path.join(__dirname, '../scripts/googleMaps.js'), 'utf8');

test('Google Maps errors redact API key query parameters from console-safe messages', () => {
  const window = {};
  vm.runInNewContext(loaderSource, { window });

  const message = window.YolaGoogleMaps.safeErrorMessage({
    stack: 'Error at https://maps.googleapis.com/maps/api/js?key=private-value&libraries=places:38',
  });

  assert.equal(message.includes('private-value'), false);
  assert.match(message, /key=\[redacted\]/);
  assert.match(message, /libraries=places/);
});
