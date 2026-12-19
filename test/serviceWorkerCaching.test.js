const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const serviceWorkerSource = fs.readFileSync(path.join(__dirname, '../sw.js'), 'utf8');

function createServiceWorker(fetch) {
  const listeners = {};
  const cachedResponses = new Map();
  const cache = {
    async match(request) {
      return cachedResponses.get(request.url);
    },
    async put(request, response) {
      cachedResponses.set(request.url, response);
    },
    async keys() {
      return Array.from(cachedResponses.keys());
    },
    async delete(url) {
      return cachedResponses.delete(url);
    }
  };
  const caches = {
    async open() {
      return cache;
    },
    async match(url) {
      return cachedResponses.get(url);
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

  return { cachedResponses, dispatchFetch };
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

test('HTML navigation remains network-first and is not stored in the static cache', async () => {
  let fetchCount = 0;
  const worker = createServiceWorker(async () => {
    fetchCount += 1;
    return response('html');
  });
  const event = worker.dispatchFetch('https://app.example.test/index.html', {
    mode: 'navigate',
    destination: 'document',
    accept: 'text/html'
  });

  assert.equal((await event.response).label, 'html');
  assert.equal(fetchCount, 1);
  assert.equal(worker.cachedResponses.size, 0);
});
