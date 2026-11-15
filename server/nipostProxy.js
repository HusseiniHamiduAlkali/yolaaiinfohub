const express = require('express');
const fetch = require('node-fetch');
const rateLimit = require('express-rate-limit');

const router = express.Router();
const API_BASE = 'https://api.postcode.gov.ng/v1';

router.use(rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many postcode requests. Please try again shortly.' }
}));

function readQueryString(value, name, maxLength) {
  if (typeof value !== 'string') return { error: `${name} must be a single string value.` };
  const normalized = value.trim();
  if (!normalized || normalized.length > maxLength) return { error: `${name} is required and must be at most ${maxLength} characters.` };
  return { value: normalized };
}

async function forward(req, res, path, query) {
  const apiKey = process.env.NIPOST_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: 'NIPOST postcode lookup is not configured.' });
  }

  const url = new URL(API_BASE + path);
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined) url.searchParams.set(key, String(value));
  });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url.toString(), {
      headers: { 'X-API-Key': apiKey, Accept: 'application/json' },
      signal: controller.signal,
      redirect: 'error'
    });
    const raw = await response.text();
    let payload;
    try {
      payload = raw ? JSON.parse(raw) : {};
    } catch (error) {
      console.error('NIPOST returned a non-JSON response:', error.message);
      return res.status(502).json({ error: 'NIPOST returned an unreadable response.' });
    }
    return res.status(response.status).json(payload);
  } catch (error) {
    if (error.name === 'AbortError') {
      return res.status(504).json({ error: 'NIPOST postcode request timed out. Please try again.' });
    }
    console.error('NIPOST API request failed:', error);
    return res.status(502).json({ error: 'NIPOST postcode service is temporarily unavailable.' });
  } finally {
    clearTimeout(timeout);
  }
}

router.get('/search/autocomplete', (req, res) => {
  const query = readQueryString(req.query.q, 'q', 100);
  if (query.error) return res.status(400).json({ error: query.error });
  return forward(req, res, '/search/autocomplete', { q: query.value });
});

router.get('/lookup', (req, res) => {
  const code = readQueryString(req.query.code, 'code', 40);
  if (code.error) return res.status(400).json({ error: code.error });
  const level = req.query.level === undefined ? 2 : Number(req.query.level);
  if (!Number.isInteger(level) || level < 1 || level > 2) {
    return res.status(400).json({ error: 'level must be an integer between 1 and 2.' });
  }
  return forward(req, res, '/lookup', { code: code.value, level });
});

router.get('/search/reverse', (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (req.query.lat === undefined || req.query.lng === undefined || !Number.isFinite(lat) || lat < -90 || lat > 90 ||
      !Number.isFinite(lng) || lng < -180 || lng > 180) {
    return res.status(400).json({ error: 'lat and lng must be valid geographic coordinates.' });
  }
  const maxDistance = req.query.max_distance_m === undefined ? 25 : Number(req.query.max_distance_m);
  if (!Number.isFinite(maxDistance) || maxDistance < 0 || maxDistance > 250) {
    return res.status(400).json({ error: 'max_distance_m must be between 0 and 250.' });
  }
  return forward(req, res, '/search/reverse', {
    lat,
    lng,
    max_distance_m: maxDistance
  });
});

module.exports = router;
