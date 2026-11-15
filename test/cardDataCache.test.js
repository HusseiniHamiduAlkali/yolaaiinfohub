const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const cacheSource = fs.readFileSync(path.join(__dirname, '../scripts/cardDataCache.js'), 'utf8');

function createCache(fetch, now = Date.now) {
  const documentListeners = {};
  const windowListeners = {};
  const window = {
    API_BASE: 'https://api.example.test',
    location: { hostname: 'example.test' },
    getApiBase() { return this.API_BASE; },
    getAppLanguage() { return 'en'; },
    addEventListener(name, callback) { windowListeners[name] = callback; }
  };
  const document = {
    addEventListener(name, callback) { documentListeners[name] = callback; }
  };

  vm.runInNewContext(cacheSource, {
    window,
    document,
    fetch,
    Date: { now },
    console: { warn() {} }
  });

  return { cache: window.cardDataCache, documentListeners, windowListeners, window };
}

function jsonResponse(items) {
  return { ok: true, json: async () => ({ items }) };
}

test('startup preload fetches each database-backed card list once and shares the cached results', async () => {
  const urls = [];
  const { cache } = createCache(async url => {
    urls.push(url);
    return jsonResponse([]);
  });

  await cache.preload();
  await Promise.all([
    cache.navigationPlaces(),
    cache.professionals(),
    cache.schools('en'),
    cache.communityCategory('community-announcements'),
    cache.communityCategory('top-stories'),
    cache.communityCategory('community-organisations'),
    cache.communityCategory('activities-programs'),
    cache.communityCategory('health-services'),
    cache.communityCategory('radio-tv-stations'),
    cache.communityCategory('events'),
    cache.communityCategory('sustainable-initiatives')
  ]);

  assert.equal(urls.length, 11);
  assert.deepEqual(urls.sort(), [
    'https://api.example.test/api/content/community?category=community-announcements&limit=50',
    'https://api.example.test/api/content/community?category=top-stories&limit=50',
    'https://api.example.test/api/content/community?category=community-organisations&limit=50',
    'https://api.example.test/api/content/community?category=activities-programs&limit=50',
    'https://api.example.test/api/content/community?category=health-services&limit=50',
    'https://api.example.test/api/content/community?category=radio-tv-stations&limit=50',
    'https://api.example.test/api/content/community?category=events&limit=50',
    'https://api.example.test/api/content/community?category=sustainable-initiatives&limit=50',
    'https://api.example.test/api/content/navigation-places?limit=200&view=cards',
    'https://api.example.test/api/content/professionals?limit=200',
    'https://api.example.test/api/content/schools?language=en'
  ].sort());
});

test('simultaneous consumers share the same in-flight request', async () => {
  let fetchCount = 0;
  const { cache } = createCache(async () => {
    fetchCount += 1;
    await Promise.resolve();
    return jsonResponse([{ slug: 'professional' }]);
  });

  const results = await Promise.all([cache.professionals(), cache.professionals()]);

  assert.equal(fetchCount, 1);
  assert.equal(results[0], results[1]);
});

test('failed or invalid card-list responses are not cached and can be retried', async () => {
  let fetchCount = 0;
  let now = 1000;
  const { cache } = createCache(async () => {
    fetchCount += 1;
    return fetchCount === 1 ? jsonResponse(null) : jsonResponse([{ slug: 'school' }]);
  }, () => now);

  await assert.rejects(cache.schools('en'), /invalid/);
  await assert.rejects(cache.schools('en'), /invalid/);
  assert.equal(fetchCount, 1, 'repeated navigation should reuse the recent failure instead of retrying');

  now += 30000;
  const result = await cache.schools('en');

  assert.equal(fetchCount, 2);
  assert.equal(result.items[0].slug, 'school');
});

test('startup event triggers preloading and language changes load the selected school feed', async () => {
  const urls = [];
  const { cache, documentListeners } = createCache(async url => {
    urls.push(url);
    return jsonResponse([]);
  });

  await documentListeners.DOMContentLoaded();
  documentListeners.languageChanged({ detail: { language: 'ha' } });
  await cache.schools('ha');

  assert.ok(urls.includes('https://api.example.test/api/content/schools?language=ha'));
  assert.equal(urls.filter(url => url.endsWith('/api/content/schools?language=ha')).length, 1);
});
