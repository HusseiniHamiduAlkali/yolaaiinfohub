const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const serviceWorkerSource = fs.readFileSync(path.join(__dirname, '../sw.js'), 'utf8');
const cacheName = serviceWorkerSource.match(/const CACHE_NAME = '([^']+)'/)[1];
const runtimeCacheName = serviceWorkerSource.match(/const RUNTIME_CACHE = '([^']+)'/)[1];

function createServiceWorker(fetch) {
  const listeners = {};
  const cacheStores = new Map();
  const requestUrl = (request) => typeof request === 'string'
    ? new URL(request, 'https://app.example.test').href
    : request.url;
  const cacheFor = (name) => {
    if (cacheStores.has(name)) return cacheStores.get(name);
    const responses = new Map();
    const cache = {
      responses,
      async match(request) {
        return responses.get(requestUrl(request));
      },
      async put(request, response) {
        responses.set(requestUrl(request), response);
      },
      async keys() {
        return Array.from(responses.keys());
      },
      async delete(url) {
        return responses.delete(url);
      }
    };
    cacheStores.set(name, cache);
    return cache;
  };
  const cachedResponses = cacheFor(runtimeCacheName).responses;
  const precachedResponses = cacheFor(cacheName).responses;
  const caches = {
    async open(name) {
      return cacheFor(name);
    },
    async match(url) {
      for (const cache of cacheStores.values()) {
        const response = await cache.match(url);
        if (response) return response;
      }
      return undefined;
    }
  };

  vm.runInNewContext(serviceWorkerSource, {
    self: {
      location: {
        origin: 'https://app.example.test',
        toString() {
          return 'https://app.example.test/sw.js';
        }
      },
      addEventListener(name, callback) {
        listeners[name] = callback;
      }
    },
    caches,
    fetch,
    URL,
    console: { log() {}, warn() {} }
  });

  function dispatchFetch(url, options = {}) {
    const event = {
      request: {
        url,
        method: options.method || 'GET',
        mode: options.mode || 'cors',
        destination: options.destination || '',
        headers: { get: () => options.accept || '' }
      },
      waitUntil(promise) {
        this.lifetime = promise;
      },
      respondWith(promise) {
        this.response = promise;
      }
    };
    listeners.fetch(event);
    return event;
  }

  return { cachedResponses, precachedResponses, dispatchFetch };
}

function response(label) {
  return {
    ok: true,
    type: 'basic',
    label,
    clone() {
      return response(label);
    }
  };
}

test('static files prefer the network and fall back to cached content offline', async () => {
  let fetchCount = 0;
  let online = true;
  const worker = createServiceWorker(async () => {
    if (!online) throw new Error('offline');
    return response('network-' + ++fetchCount);
  });
  const url = 'https://app.example.test/scripts/app.js?v=3';

  const firstRequest = worker.dispatchFetch(url);
  assert.equal((await firstRequest.response).label, 'network-1');
  await firstRequest.lifetime;
  assert.equal(worker.cachedResponses.get(url).label, 'network-1');

  const secondRequest = worker.dispatchFetch(url);
  assert.equal((await secondRequest.response).label, 'network-2');
  await secondRequest.lifetime;
  assert.equal(fetchCount, 2);
  assert.equal(worker.cachedResponses.get(url).label, 'network-2');

  online = false;
  const offlineRequest = worker.dispatchFetch(url);
  assert.equal((await offlineRequest.response).label, 'network-2');
  await offlineRequest.lifetime;
});

test('pre-cached DealzInfo modules are served offline before their first visit', async () => {
  const worker = createServiceWorker(async () => {
    throw new Error('offline');
  });
  const url = 'https://app.example.test/components/dealzinfo/public/js/features/pages/calendar.js';
  worker.precachedResponses.set(url, response('pre-cached calendar'));

  const offlineRequest = worker.dispatchFetch(url);

  assert.equal((await offlineRequest.response).label, 'pre-cached calendar');
  await offlineRequest.lifetime;
});

test('the offline manifest contains the complete DealzInfo module and photo directories', () => {
  const manifest = serviceWorkerSource.match(/const ASSETS_TO_CACHE = \[([\s\S]*?)\];/)[1];
  const assets = new Set([...manifest.matchAll(/'([^']+)'/g)].map(([, asset]) => asset));
  const repositoryRoot = path.join(__dirname, '..');
  const filesUnder = (directory) => fs.readdirSync(directory, { withFileTypes: true })
    .flatMap((entry) => {
      const file = path.join(directory, entry.name);
      return entry.isDirectory() ? filesUnder(file) : [file];
    });
  const assetRoots = [
    ['components/dealzinfo/public/js', (file) => file.endsWith('.js')],
    ['components/dealzinfo/public/img/items', (file) => /\.(?:png|jpe?g|webp)$/i.test(file)],
  ];

  for (const [root, isIncludedAsset] of assetRoots) {
    const files = filesUnder(path.join(repositoryRoot, root))
      .filter(isIncludedAsset)
      .map((file) => `/${path.relative(repositoryRoot, file).split(path.sep).join('/')}`);
    for (const file of files) assert.ok(assets.has(file), `${file} should be pre-cached`);
  }
  for (const asset of ['/index.html', '/templates/dealz.html', '/components/dealzinfo.js']) {
    assert.ok(assets.has(asset), `${asset} should be pre-cached`);
  }
});

test('API requests bypass the service-worker cache', async () => {
  let fetchCount = 0;
  const worker = createServiceWorker(async () => {
    fetchCount += 1;
    return response('network');
  });

  const event = worker.dispatchFetch('https://app.example.test/api/content/users.js');

  assert.equal(event.response, undefined);
  assert.equal(fetchCount, 0);
  assert.equal(worker.cachedResponses.size, 0);
});

test('the app shell navigation is available offline after being cached', async () => {
  let fetchCount = 0;
  let online = true;
  const worker = createServiceWorker(async () => {
    if (!online) throw new Error('offline');
    fetchCount += 1;
    return response('html');
  });

  const onlineRequest = worker.dispatchFetch('https://app.example.test/index.html', {
    mode: 'navigate',
    destination: 'document',
    accept: 'text/html'
  });

  assert.equal((await onlineRequest.response).label, 'html');
  await onlineRequest.lifetime;
  assert.equal(fetchCount, 1);

  online = false;
  const offlineRequest = worker.dispatchFetch('https://app.example.test/', {
    mode: 'navigate',
    destination: 'document',
    accept: 'text/html'
  });
  assert.equal((await offlineRequest.response).label, 'html');
  await offlineRequest.lifetime;
});

test('the DealzInfo template fragment is available offline after being cached', async () => {
  let online = true;
  const worker = createServiceWorker(async () => {
    if (!online) throw new Error('offline');
    return response('dealz-template');
  });
  const url = 'https://app.example.test/templates/dealz.html';

  const onlineRequest = worker.dispatchFetch(url);
  assert.equal((await onlineRequest.response).label, 'dealz-template');
  await onlineRequest.lifetime;

  online = false;
  const offlineRequest = worker.dispatchFetch(url);
  assert.equal((await offlineRequest.response).label, 'dealz-template');
  await offlineRequest.lifetime;
});
