const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const cacheSource = fs.readFileSync(path.join(__dirname, '../scripts/cardDataCache.js'), 'utf8');

function createCache(fetch, now = Date.now, sessionStorage = new Map()) {
  const documentListeners = {};
  const windowListeners = {};
  const window = {
    API_BASE: 'https://api.example.test',
    location: { hostname: 'example.test' },
    sessionStorage: {
      getItem(key) { return sessionStorage.has(key) ? sessionStorage.get(key) : null; },
      setItem(key, value) { sessionStorage.set(key, value); },
      removeItem(key) { sessionStorage.delete(key); }
    },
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

test('section card lists are fetched only when requested and share cached results', async () => {
  const urls = [];
  const { cache } = createCache(async url => {
    urls.push(url);
    return jsonResponse([]);
  });

  assert.equal(urls.length, 0, 'loading the shared cache module must not start network requests');
  await Promise.all([
    cache.schools('en'),
    cache.schools('en'),
    cache.navigationPlaces(),
    cache.professionals(),
    cache.communityCategory('community-announcements')
  ]);

  assert.equal(urls.length, 4);
  assert.deepEqual(urls.sort(), [
    'https://api.example.test/api/content/community?category=community-announcements&limit=50&language=en',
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

test('professional directory caches each requested language separately', async () => {
  const urls = [];
  const { cache } = createCache(async url => {
    urls.push(url);
    return jsonResponse([{ slug: 'professional' }]);
  });

  await Promise.all([
    cache.professionals('en'),
    cache.professionals('ha'),
    cache.professionals('ha')
  ]);

  assert.deepEqual(urls.sort(), [
    'https://api.example.test/api/content/professionals?limit=200',
    'https://api.example.test/api/content/professionals?limit=200&language=ha'
  ].sort());
});

test('all directory card datasets survive an app reload without another request', async () => {
  const sessionStorage = new Map();
  let fetchCount = 0;
  const firstPage = createCache(async () => {
    fetchCount += 1;
    return jsonResponse([{ slug: 'announcement' }]);
  }, Date.now, sessionStorage);

  await Promise.all([
    firstPage.cache.navigationPlaces(),
    firstPage.cache.professionals(),
    firstPage.cache.schools('en'),
    firstPage.cache.communityCategory('community-announcements')
  ]);
  const restoredPage = createCache(async () => {
    fetchCount += 1;
    return jsonResponse([]);
  }, Date.now, sessionStorage);
  const results = await Promise.all([
    restoredPage.cache.navigationPlaces(),
    restoredPage.cache.professionals(),
    restoredPage.cache.schools('en'),
    restoredPage.cache.communityCategory('community-announcements')
  ]);

  assert.equal(fetchCount, 4);
  assert.deepEqual(results.map(result => result.items[0].slug), [
    'announcement', 'announcement', 'announcement', 'announcement'
  ]);
});

test('card data remains cached for the lifetime of its browser tab', async () => {
  const sessionStorage = new Map();
  let now = 1000;
  let fetchCount = 0;
  const firstPage = createCache(async () => {
    fetchCount += 1;
    return jsonResponse([{ slug: 'old-announcement' }]);
  }, () => now, sessionStorage);

  await firstPage.cache.communityCategory('community-announcements');
  now += 5 * 60 * 1000 + 1;
  const restoredPage = createCache(async () => {
    fetchCount += 1;
    return jsonResponse([{ slug: 'new-announcement' }]);
  }, () => now, sessionStorage);
  const result = await restoredPage.cache.communityCategory('community-announcements');

  assert.equal(fetchCount, 1);
  assert.equal(result.items[0].slug, 'old-announcement');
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

test('a language change does not fetch school data until EduInfo requests it', async () => {
  const urls = [];
  const { cache, documentListeners, windowListeners } = createCache(async url => {
    urls.push(url);
    return jsonResponse([]);
  });

  assert.equal(documentListeners.DOMContentLoaded, undefined);
  assert.equal(windowListeners.languageChanged, undefined);
  assert.equal(urls.length, 0);

  await cache.schools('ha');

  assert.ok(urls.includes('https://api.example.test/api/content/schools?language=ha'));
  assert.equal(urls.filter(url => url.endsWith('/api/content/schools?language=ha')).length, 1);
});
