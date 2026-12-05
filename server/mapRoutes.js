'use strict';

const fetch = require('node-fetch');
const GOOGLE_ROUTES_URL = 'https://routes.googleapis.com/directions/v2:computeRoutes';
const ROUTE_MODES = Object.freeze({
  DRIVING: 'DRIVE',
  WALKING: 'WALK',
  BICYCLING: 'BICYCLE',
  DRIVE: 'DRIVE',
  WALK: 'WALK',
  BICYCLE: 'BICYCLE',
});

function isCurrentLocation(value) {
  if (typeof value !== 'string') return false;

  // The model does not always use the exact label shown in the UI. Treat the
  // common spoken and typed equivalents as the browser location, rather than
  // sending phrases such as "where I am" to Google as an address.
  return /\b(?:my|our|the user'?s)\s+(?:(?:current|present|physical)\s+)?(?:location|position|gps)\b|\b(?:current|present|physical)\s+(?:location|position|gps)\b|\b(?:browser|device)(?:['’]s)?\s+(?:current\s+)?(?:location|position|gps)\b|\bfrom\s+(?:here|where\s+i\s+(?:am|['’]m))\b|\bwhere\s+i\s+(?:am|['’]m)(?:\s+(?:now|currently))?\b|\bnear\s+me\b/i.test(value);
}

function normalizePoint(value, field, currentLocation) {
  if (isCurrentLocation(value) && currentLocation) value = currentLocation;

  if (value && typeof value === 'object') {
    const latValue = value.lat ?? value.latitude;
    const lngValue = value.lng ?? value.longitude;
    const lat = Number(latValue);
    const lng = Number(lngValue);
    if (latValue == null || lngValue == null || String(latValue).trim() === '' || String(lngValue).trim() === '') {
      throw new Error(`The ${field} coordinates are invalid.`);
    }
    if (Number.isFinite(lat) && Number.isFinite(lng) &&
      lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return {
        request: { location: { latLng: { latitude: lat, longitude: lng } } },
        handoff: { lat, lng, label: String(value.label || `${lat}, ${lng}`).slice(0, 200) },
      };
    }
    throw new Error(`The ${field} coordinates are invalid.`);
  }

  const address = String(value || '').trim();
  if (!address) throw new Error(`A ${field} is required before calculating a route.`);
  if (isCurrentLocation(address)) {
    throw new Error('Current location is not available. Ask the user to allow location access or provide a starting point.');
  }
  if (address.length > 200) throw new Error(`The ${field} is too long.`);

  return {
    request: { address },
    handoff: address,
  };
}

function normalizeMapRouteRequest(args, options = {}) {
  const originValue = args?.origin;
  const destinationValue = args?.destination;
  const currentLocation = options.currentLocation;
  const origin = normalizePoint(originValue, 'starting point', currentLocation);
  const destination = normalizePoint(destinationValue, 'destination', currentLocation);
  const requestedMode = String(args?.travelMode || args?.mode || 'DRIVING').toUpperCase();
  const travelMode = ROUTE_MODES[requestedMode];
  if (!travelMode) throw new Error('Choose driving, walking, or cycling for this route.');

  return {
    request: {
      origin: origin.request,
      destination: destination.request,
      travelMode,
      ...(travelMode === 'DRIVE' ? { routingPreference: 'TRAFFIC_AWARE' } : {}),
    },
    handoff: {
      origin: origin.handoff,
      destination: destination.handoff,
      travelMode: travelMode === 'DRIVE' ? 'DRIVING' : travelMode === 'WALK' ? 'WALKING' : 'BICYCLING',
    },
  };
}

function durationMillis(value) {
  if (typeof value !== 'string') return NaN;
  const match = value.match(/^(\d+(?:\.\d+)?)s$/);
  return match ? Number(match[1]) * 1000 : NaN;
}

function formatRouteMetrics(distanceMeters, milliseconds) {
  return {
    distance: `${(distanceMeters / 1000).toFixed(1)} km`,
    duration: `${Math.max(1, Math.round(milliseconds / 60000))} min`,
  };
}

async function calculateMapRoute(args, options = {}) {
  const apiKey = options.apiKey || process.env.MAPS_API_KEY;
  if (!apiKey) throw new Error('Map routing is not configured on the server.');
  const fetchImpl = options.fetchImpl || fetch;
  const normalized = normalizeMapRouteRequest(args, options);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs || 15000);
  let data;
  try {
    const response = await fetchImpl(GOOGLE_ROUTES_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'routes.distanceMeters,routes.duration',
      },
      body: JSON.stringify(normalized.request),
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`Google Routes could not calculate this trip (HTTP ${response.status}).`);
    }
    data = await response.json();
  } catch (error) {
    if (controller.signal.aborted) throw new Error('Google Routes request timed out. Please try the route again.');
    throw error;
  } finally {
    clearTimeout(timeout);
  }

  const route = Array.isArray(data?.routes) ? data.routes[0] : null;
  const rawDistanceMeters = route?.distanceMeters;
  const distanceMeters = Number(rawDistanceMeters);
  const travelTimeMillis = durationMillis(route?.duration);
  if (rawDistanceMeters == null || rawDistanceMeters === '' ||
    !Number.isFinite(distanceMeters) || distanceMeters < 0 ||
    !Number.isFinite(travelTimeMillis) || travelTimeMillis < 0) {
    throw new Error('Google Routes returned incomplete distance or travel-time data.');
  }

  return {
    ...normalized.handoff,
    distanceMeters,
    durationMillis: travelTimeMillis,
    ...formatRouteMetrics(distanceMeters, travelTimeMillis),
  };
}

module.exports = {
  calculateMapRoute,
  isCurrentLocation,
  normalizeMapRouteRequest,
};
