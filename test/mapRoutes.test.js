'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateMapRoute, normalizeMapRouteRequest } = require('../server/mapRoutes');

test('route requests normalize addresses and supported travel modes', () => {
  const route = normalizeMapRouteRequest({
    origin: 'Yola International Airport',
    destination: 'Jimeta Modern Market',
    travelMode: 'WALKING',
  });

  assert.deepEqual(route.request.origin, { address: 'Yola International Airport' });
  assert.deepEqual(route.request.destination, { address: 'Jimeta Modern Market' });
  assert.equal(route.request.travelMode, 'WALK');
  assert.equal(route.handoff.travelMode, 'WALKING');
});

test('route requests require endpoints and valid coordinate ranges', () => {
  assert.throws(
    () => normalizeMapRouteRequest({ origin: 'Yola' }),
    /destination is required/,
  );
  assert.throws(
    () => normalizeMapRouteRequest({ origin: { lat: 100, lng: 12 }, destination: 'Jimeta' }),
    /coordinates are invalid/,
  );
  assert.throws(
    () => normalizeMapRouteRequest({ origin: 'Yola', destination: 'Jimeta', travelMode: 'TRANSIT' }),
    /driving, walking, or cycling/,
  );
});

test('route calculation returns measured distance and duration for the map handoff', async () => {
  let requestUrl;
  let requestOptions;
  const route = await calculateMapRoute({
    origin: 'Yola',
    destination: 'Jimeta',
    travelMode: 'DRIVING',
  }, {
    apiKey: 'test-key',
    fetchImpl: async (url, options) => {
      requestUrl = url;
      requestOptions = options;
      return {
        ok: true,
        json: async () => ({ routes: [{ distanceMeters: 12345, duration: '2580s' }] }),
      };
    },
  });

  assert.equal(requestUrl, 'https://routes.googleapis.com/directions/v2:computeRoutes');
  assert.equal(requestOptions.headers['X-Goog-Api-Key'], 'test-key');
  assert.equal(JSON.parse(requestOptions.body).routingPreference, 'TRAFFIC_AWARE');
  assert.equal(route.distance, '12.3 km');
  assert.equal(route.duration, '43 min');
  assert.equal(route.distanceMeters, 12345);
  assert.equal(route.durationMillis, 2580000);
  assert.equal(route.travelMode, 'DRIVING');
});

test('current-location origins require granted coordinates', () => {
  assert.throws(
    () => normalizeMapRouteRequest({ origin: 'My current location', destination: 'Jimeta' }),
    /Current location is not available/,
  );

  const route = normalizeMapRouteRequest({
    origin: 'My current location',
    destination: 'Jimeta',
  }, {
    currentLocation: { lat: 9.2, lng: 12.5, label: 'My current location' },
  });
  assert.deepEqual(route.request.origin, { location: { latLng: { latitude: 9.2, longitude: 12.5 } } });
  assert.deepEqual(route.handoff.origin, { lat: 9.2, lng: 12.5, label: 'My current location' });
});

test('current-location origin wording from the AI uses granted coordinates', () => {
  for (const origin of ['where I am', 'my current position', 'from here', 'the browser location']) {
    const route = normalizeMapRouteRequest({ origin, destination: 'Jimeta' }, {
      currentLocation: { lat: 9.2, lng: 12.5, label: 'My current location' },
    });
    assert.deepEqual(
      route.request.origin,
      { location: { latLng: { latitude: 9.2, longitude: 12.5 } } },
      origin,
    );
  }
});

test('route calculation surfaces provider failures and incomplete metrics', async () => {
  const args = { origin: 'Yola', destination: 'Jimeta' };
  await assert.rejects(
    calculateMapRoute(args, {
      apiKey: 'test-key',
      fetchImpl: async () => ({ ok: false, status: 403 }),
    }),
    /HTTP 403/,
  );
  await assert.rejects(
    calculateMapRoute(args, {
      apiKey: 'test-key',
      fetchImpl: async () => ({
        ok: true,
        json: async () => ({ routes: [{ distanceMeters: 1000, duration: 'unknown' }] }),
      }),
    }),
    /incomplete distance or travel-time data/,
  );
});
