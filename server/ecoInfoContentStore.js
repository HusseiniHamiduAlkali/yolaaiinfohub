const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const CONTENT_FILES = Object.freeze({
  centres: 'recycling-centres.json',
  'waste-categories': 'waste-categories.json',
  schedule: 'schedule.json',
  tips: 'tips.json'
});
const DEFAULT_DATA_DIR = path.join(__dirname, '..', 'components', 'ecoinfo', 'data');

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function hasStrings(value) {
  return Array.isArray(value) && value.every(item => typeof item === 'string');
}

function hasUniqueIds(items) {
  if (!Array.isArray(items) || items.length === 0) return false;
  const ids = items.map(item => item?.id);
  return ids.every(id =>
    Number.isInteger(id) ||
    (typeof id === 'string' && /^[A-Za-z0-9_-]+$/.test(id))
  ) && new Set(ids.map(String)).size === ids.length;
}

function validateEcoInfoContent(collection, data) {
  if (collection === 'centres') {
    if (!Array.isArray(data) || !hasUniqueIds(data)) {
      return 'Centres must be a non-empty array with unique IDs.';
    }
    if (data.some(item =>
      !isRecord(item) ||
      ['name', 'type', 'address'].some(key => typeof item[key] !== 'string' || !item[key].trim()) ||
      !hasStrings(item.materials) ||
      (![null, undefined].includes(item.lat) &&
        (typeof item.lat !== 'number' || !Number.isFinite(item.lat) || item.lat < -90 || item.lat > 90)) ||
      (![null, undefined].includes(item.lon) &&
        (typeof item.lon !== 'number' || !Number.isFinite(item.lon) || item.lon < -180 || item.lon > 180)) ||
      (![null, undefined].includes(item.pays) && typeof item.pays !== 'boolean')
    )) {
      return 'Each centre needs a name, type, address, materials list, and valid optional coordinates/payment value.';
    }
    return null;
  }

  if (collection === 'waste-categories') {
    if (!isRecord(data) || !hasUniqueIds(data.categories)) {
      return 'Waste categories must contain a non-empty categories list with unique IDs.';
    }
    if (data.categories.some(item =>
      !isRecord(item) ||
      ['label', 'material'].some(key => typeof item[key] !== 'string' || !item[key].trim()) ||
      !hasStrings(item.keywords)
    )) {
      return 'Each waste category needs a label, material, and keywords list.';
    }
    return null;
  }

  if (collection === 'schedule') {
    if (!isRecord(data) || typeof data.provider !== 'string' ||
        typeof data.note !== 'string' || !hasUniqueIds(data.zones)) {
      return 'The schedule needs provider and note text plus a non-empty zones list with unique IDs.';
    }
    if (data.zones.some(zone =>
      !isRecord(zone) ||
      ['name', 'lga', 'window', 'crew'].some(key => typeof zone[key] !== 'string' || !zone[key].trim()) ||
      ['general', 'recyclables', 'organic'].some(key =>
        !hasStrings(zone[key]) || zone[key].some(day =>
          !['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].includes(day)
        )
      )
    )) {
      return 'Each schedule zone needs a name, LGA, collection window, crew, and collection-day lists.';
    }
    return null;
  }

  if (collection === 'tips') {
    if (!isRecord(data) || !hasUniqueIds(data.tips) || !isRecord(data.carbonFactors)) {
      return 'The eco library needs a non-empty tips list with unique IDs and carbon factors.';
    }
    if (data.tips.some(tip =>
      !isRecord(tip) ||
      ['category', 'title', 'body', 'impact'].some(key => typeof tip[key] !== 'string' || !tip[key].trim())
    )) {
      return 'Each eco tip needs category, title, body, and impact text.';
    }
    if (Object.values(data.carbonFactors).some(factor =>
      typeof factor !== 'number' || !Number.isFinite(factor) || factor < 0
    )) {
      return 'Carbon factors must all be finite, non-negative numbers.';
    }
    return null;
  }

  return 'Unknown EcoInfo content collection.';
}

function isEcoInfoContentCollection(collection) {
  return Object.hasOwn(CONTENT_FILES, collection);
}

function getEcoInfoContent(collection, dataDir = DEFAULT_DATA_DIR) {
  if (!isEcoInfoContentCollection(collection)) return null;
  const filePath = path.join(dataDir, CONTENT_FILES[collection]);
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const validationError = validateEcoInfoContent(collection, data);
  if (validationError) throw new Error(validationError);
  return { data, updatedAt: fs.statSync(filePath).mtime.toISOString() };
}

function listEcoInfoContent(dataDir = DEFAULT_DATA_DIR) {
  return Object.keys(CONTENT_FILES).map(collection => ({
    collection,
    updatedAt: getEcoInfoContent(collection, dataDir).updatedAt
  }));
}

function saveEcoInfoContent(collection, data, dataDir = DEFAULT_DATA_DIR) {
  if (!isEcoInfoContentCollection(collection)) return 'Unknown EcoInfo content collection.';
  const validationError = validateEcoInfoContent(collection, data);
  if (validationError) return validationError;

  const filePath = path.join(dataDir, CONTENT_FILES[collection]);
  const temporaryPath = `${filePath}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  try {
    fs.writeFileSync(temporaryPath, `${JSON.stringify(data, null, 2)}\n`);
    fs.renameSync(temporaryPath, filePath);
  } catch (error) {
    if (fs.existsSync(temporaryPath)) fs.unlinkSync(temporaryPath);
    throw error;
  }
  return null;
}

module.exports = {
  CONTENT_FILES,
  getEcoInfoContent,
  isEcoInfoContentCollection,
  listEcoInfoContent,
  saveEcoInfoContent
};
