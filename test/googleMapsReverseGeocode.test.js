'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const loaderSource = fs.readFileSync(path.join(__dirname, '../scripts/googleMaps.js'), 'utf8');

function createMapsClient(geocodeBody) {
  const requests = [];
  const window = { getApiBase: () => '' };
  const fetch = async (url, options) => {
    requests.push({ url, options });
    if (url === '/api/maps-key') {
      return { ok: true, json: async () => ({ apiKey: 'test-key' }) };
    }
    return { ok: true, json: async () => geocodeBody };
  };
  vm.runInNewContext(loaderSource, {
    window,
    fetch,
    AbortController,
    setTimeout,
    clearTimeout,
  });
  return { maps: window.YolaGoogleMaps, requests };
}

test('reverse geocoding returns useful address fields without coordinates', async () => {
  const { maps, requests } = createMapsClient({
    results: [{
      formattedAddress: 'Jimeta, Yola, Adamawa, Nigeria',
      addressComponents: [
        { longText: 'Jimeta', types: ['locality'] },
        { longText: 'Yola', types: ['administrative_area_level_2'] },
        { longText: 'Adamawa', types: ['administrative_area_level_1'] },
        { longText: 'Nigeria', types: ['country'] },
      ],
    }],
  });

  const location = await maps.reverseGeocode(9.2, 12.5);
  const plainLocation = JSON.parse(JSON.stringify(location));

  assert.equal(plainLocation.formattedAddress, 'Jimeta, Yola, Adamawa, Nigeria');
  assert.equal(plainLocation.locality, 'Jimeta');
  assert.equal(plainLocation.district, 'Yola');
  assert.equal(plainLocation.region, 'Adamawa');
  assert.equal(plainLocation.country, 'Nigeria');
  assert.equal('lat' in plainLocation, false);
  assert.equal('lng' in plainLocation, false);
  assert.match(requests[1].url, /geocode\/location\/9\.2%2C12\.5/);
});

test('reverse geocoding accepts partial address results and rejects missing results', async () => {
  const partial = createMapsClient({
    results: [{ formattedAddress: 'A readable place name' }],
  });
  assert.equal((await partial.maps.reverseGeocode(9.2, 12.5)).formattedAddress, 'A readable place name');

  const empty = createMapsClient({ results: [] });
  await assert.rejects(empty.maps.reverseGeocode(9.2, 12.5), /could not resolve a readable address/);
});

test('reverse geocoding rejects invalid coordinates before making a request', async () => {
  const { maps, requests } = createMapsClient({ results: [] });
  await assert.rejects(maps.reverseGeocode(91, 12.5), /Valid coordinates are required/);
  assert.equal(requests.length, 0);
});
