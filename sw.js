// Service Worker for Yola AI Info Hub PWA
const CACHE_NAME = 'yola-ai-hub-v6';
const RUNTIME_CACHE = 'yola-runtime-v6';
const ASSETS_TO_CACHE = [
  '/index.html',
  '/templates/dealz.html',
  '/components/dealzinfo.js',
  '/components/dealzinfo/catalog-data.js',
  '/components/dealzinfo/public/css/dealz.css',
  '/components/dealzinfo/public/js/api.js',
  '/components/dealzinfo/public/js/features/boot.js',
  '/components/dealzinfo/public/js/features/catalog.js',
  '/components/dealzinfo/public/js/features/charts.js',
  '/components/dealzinfo/public/js/features/data.js',
  '/components/dealzinfo/public/js/features/kit.js',
  '/components/dealzinfo/public/js/features/markets.js',
  '/components/dealzinfo/public/js/features/pages/admin-tools.js',
  '/components/dealzinfo/public/js/features/pages/alerts.js',
  '/components/dealzinfo/public/js/features/pages/business.js',
  '/components/dealzinfo/public/js/features/pages/businesses.js',
  '/components/dealzinfo/public/js/features/pages/calendar.js',
  '/components/dealzinfo/public/js/features/pages/compare.js',
  '/components/dealzinfo/public/js/features/pages/currency.js',
  '/components/dealzinfo/public/js/features/pages/dashboard.js',
  '/components/dealzinfo/public/js/features/pages/markets.js',
  '/components/dealzinfo/public/js/features/pages/prices.js',
  '/components/dealzinfo/public/js/features/pages/submit.js',
  '/components/dealzinfo/public/js/features/pages/trends.js',
  '/components/dealzinfo/public/js/features/pages/watchlist.js',
  '/components/dealzinfo/public/js/features/search.js',
  '/components/dealzinfo/public/js/features/share.js',
  '/components/dealzinfo/public/js/features/tour.js',
  '/components/dealzinfo/public/js/live.js',
  '/components/dealzinfo/public/js/local.js',
  '/components/dealzinfo/public/js/market-information.js',
  '/components/dealzinfo/public/js/pages/alerts.js',
  '/components/dealzinfo/public/js/pages/business.js',
  '/components/dealzinfo/public/js/pages/businesses.js',
  '/components/dealzinfo/public/js/pages/compare.js',
  '/components/dealzinfo/public/js/pages/currency.js',
  '/components/dealzinfo/public/js/pages/history.js',
  '/components/dealzinfo/public/js/pages/map.js',
  '/components/dealzinfo/public/js/pages/market.js',
  '/components/dealzinfo/public/js/pages/markets.js',
  '/components/dealzinfo/public/js/pages/overview.js',
  '/components/dealzinfo/public/js/pages/prices.js',
  '/components/dealzinfo/public/js/pages/submit.js',
  '/components/dealzinfo/public/js/pages/trends.js',
  '/components/dealzinfo/public/js/pages/watchlist.js',
  '/components/dealzinfo/public/js/price-card.js',
  '/components/dealzinfo/public/js/shared/analytics.js',
  '/components/dealzinfo/public/js/shared/format.js',
  '/components/dealzinfo/public/js/shell.js',
  '/components/dealzinfo/public/js/ui.js',
  '/components/dealzinfo/public/img/items/cmd-beans.jpg',
  '/components/dealzinfo/public/img/items/cmd-cattle.jpg',
  '/components/dealzinfo/public/img/items/cmd-cement.jpg',
  '/components/dealzinfo/public/img/items/cmd-diesel.jpg',
  '/components/dealzinfo/public/img/items/cmd-fertilizer.jpg',
  '/components/dealzinfo/public/img/items/cmd-fish.jpg',
  '/components/dealzinfo/public/img/items/cmd-fonio.jpg',
  '/components/dealzinfo/public/img/items/cmd-garri.jpg',
  '/components/dealzinfo/public/img/items/cmd-goat.jpg',
  '/components/dealzinfo/public/img/items/cmd-groundnut-oil.jpg',
  '/components/dealzinfo/public/img/items/cmd-groundnut.jpg',
  '/components/dealzinfo/public/img/items/cmd-maize.jpg',
  '/components/dealzinfo/public/img/items/cmd-millet.jpg',
  '/components/dealzinfo/public/img/items/cmd-onion.jpg',
  '/components/dealzinfo/public/img/items/cmd-palm-oil.jpg',
  '/components/dealzinfo/public/img/items/cmd-pepper.jpg',
  '/components/dealzinfo/public/img/items/cmd-petrol.jpg',
  '/components/dealzinfo/public/img/items/cmd-potato.jpg',
  '/components/dealzinfo/public/img/items/cmd-poultry.jpg',
  '/components/dealzinfo/public/img/items/cmd-rice.jpg',
  '/components/dealzinfo/public/img/items/cmd-salt.jpg',
  '/components/dealzinfo/public/img/items/cmd-sesame-seeds.jpg',
  '/components/dealzinfo/public/img/items/cmd-sheep.jpg',
  '/components/dealzinfo/public/img/items/cmd-sorghum.jpg',
  '/components/dealzinfo/public/img/items/cmd-soybeans.jpg',
  '/components/dealzinfo/public/img/items/cmd-sugar.jpg',
  '/components/dealzinfo/public/img/items/cmd-tomato.jpg',
  '/components/dealzinfo/public/img/items/cmd-vegetables.jpg',
  '/components/dealzinfo/public/img/items/cmd-wheat.jpg',
  '/components/dealzinfo/public/img/items/cmd-yam.jpg'
];

// Install event - cache essential assets
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Caching essential assets');
        return cache.addAll(ASSETS_TO_CACHE.filter(url => !url.includes('https://')))
          .catch(err => console.warn('Some assets could not be cached:', err));
      })
      .then(() => self.skipWaiting())
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(cacheNames => {
        return Promise.all(
          cacheNames.map(cacheName => {
            if (cacheName !== CACHE_NAME && cacheName !== RUNTIME_CACHE) {
              console.log('Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => self.clients.claim())
  );
});

// Fetch event - network first, then cache
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  const accept = event.request.headers.get('accept') || '';
  const isHtmlRequest = event.request.mode === 'navigate' || event.request.destination === 'document' || accept.includes('text/html');
  const isSameOriginGet = url.origin === self.location.origin && event.request.method === 'GET';
  const isAppShellNavigation = isSameOriginGet && isHtmlRequest &&
    (url.pathname === '/' || url.pathname === '/index.html');
  const isDealzTemplateRequest = isSameOriginGet && url.pathname === '/templates/dealz.html';
  const isStaticAsset = url.origin === self.location.origin &&
    event.request.method === 'GET' &&
    !url.pathname.startsWith('/api/') &&
    /\.(?:css|js|mjs|png|jpe?g|gif|webp|svg|woff2?|ttf|otf)$/i.test(url.pathname);
  const matchCached = async request => {
    const runtimeResponse = await (await caches.open(RUNTIME_CACHE)).match(request);
    if (runtimeResponse) return runtimeResponse;
    return (await caches.open(CACHE_NAME)).match(request);
  };

  const fallback404Response = async () => {
    try {
      const cached404 = await caches.match('/pages/404.html');
      if (cached404) return cached404;
    } catch (e) {
      console.warn('Error checking cache for 404 fallback:', e);
    }

    try {
      const network404 = await fetch('/pages/404.html');
      if (network404.ok) return network404;
    } catch (e) {
      console.warn('Could not fetch 404 page fallback:', e);
    }

    return new Response('<h1>Page not found</h1>', {
      status: 404,
      statusText: 'Not Found',
      headers: { 'Content-Type': 'text/html; charset=utf-8' }
    });
  };

  if (isAppShellNavigation || isDealzTemplateRequest) {
    const cachePromise = caches.open(RUNTIME_CACHE);
    const networkResponsePromise = fetch(event.request).then(async response => {
      if (response.ok && response.type === 'basic') {
        try {
          const cache = await cachePromise;
          await cache.put(event.request, response.clone());
        } catch (error) {
          console.warn('App shell could not be cached:', error);
        }
      }
      return response;
    });

    event.waitUntil(networkResponsePromise.then(() => undefined).catch(error => {
      console.warn('App shell refresh failed; using cached content if available:', error);
    }));
    event.respondWith(networkResponsePromise.catch(async error => {
      const cachedResponse = await matchCached(event.request) ||
        (isAppShellNavigation ? await matchCached(new URL('/index.html', self.location.origin).href) : null);
      if (cachedResponse) return cachedResponse;
      if (isAppShellNavigation) return fallback404Response();
      throw error;
    }));
    return;
  }

  if (isStaticAsset) {
    const cachePromise = caches.open(RUNTIME_CACHE);
    const cachedResponsePromise = matchCached(event.request);
    const networkResponsePromise = fetch(event.request).then(async response => {
      if (response.ok && response.type === 'basic') {
        try {
          const cache = await cachePromise;
          await cache.put(event.request, response.clone());
          const cachedRequests = await cache.keys();
          if (cachedRequests.length > 150) {
            await cache.delete(cachedRequests[0]);
          }
        } catch (error) {
          console.warn('Static asset could not be cached:', error);
        }
      }
      return response;
    });

    event.waitUntil(networkResponsePromise.then(() => undefined).catch(error => {
      console.warn('Static asset refresh failed; using cached content if available:', error);
    }));
    event.respondWith(networkResponsePromise.catch(async error => {
      const cachedResponse = await cachedResponsePromise;
      if (cachedResponse) return cachedResponse;
      throw error;
    }));
    return;
  }

  if (!isHtmlRequest) {
    return;
  }

  // Skip ServiceWorker interception for external vendor resources (TomTom, etc.)
  if (url.hostname !== 'localhost' && url.hostname !== '127.0.0.1' &&
      !url.hostname.endsWith(new URL(self.location).hostname.split('.').pop()) &&
      (url.pathname.includes('/vendor/') || url.pathname.includes('/maps/'))) {
    return;
  }

  event.respondWith((async () => {
    try {
      const response = await fetch(event.request);
      if (response.status === 404 && isHtmlRequest) {
        return fallback404Response();
      }
      return response;
    } catch (err) {
      console.warn('Fetch failed (service worker):', err, event.request.url);
      return fallback404Response();
    }
  })());
});

// Handle push notifications
self.addEventListener('push', event => {
  if (!event.data) return;

  let data;
  try {
    data = event.data.json();
  } catch (error) {
    console.warn('Push payload was not valid JSON:', error);
    data = { body: event.data.text() };
  }
  if (!data || typeof data !== 'object') data = { body: String(data || '') };
  const requestedUrl = data.data?.url || data.url || '/index.html';
  let targetUrl;
  try {
    const parsedUrl = new URL(requestedUrl, self.location.origin);
    targetUrl = parsedUrl.origin === self.location.origin ? parsedUrl.href : new URL('/index.html', self.location.origin).href;
  } catch (error) {
    console.warn('Push payload contained an invalid target URL:', error);
    targetUrl = new URL('/index.html', self.location.origin).href;
  }
  const options = {
    body: data.body || 'New notification from Yola AI Info Hub',
    icon: '/Data/Images/jippujam.jpg',
    badge: '/Data/Images/jippujam.jpg',
    tag: data.tag || 'notification',
    requireInteraction: data.requireInteraction || false,
    actions: data.actions || [],
    data: { ...(data.data || {}), url: targetUrl }
  };

  event.waitUntil(
    self.registration.showNotification(data.title || 'Yola AI Info Hub', options)
  );
});

// Handle notification clicks
self.addEventListener('notificationclick', event => {
  event.notification.close();

  let urlToOpen;
  try {
    const targetUrl = new URL(event.notification.data.url || '/index.html', self.location.origin);
    urlToOpen = targetUrl.origin === self.location.origin ? targetUrl.href : new URL('/index.html', self.location.origin).href;
  } catch (error) {
    console.warn('Notification click target was invalid:', error);
    urlToOpen = new URL('/index.html', self.location.origin).href;
  }

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then(windowClients => {
        const existingClient = windowClients.find(client => new URL(client.url).origin === self.location.origin);
        if (existingClient && 'focus' in existingClient) {
          if (existingClient.url !== urlToOpen && 'navigate' in existingClient) {
            return existingClient.navigate(urlToOpen).then(() => existingClient.focus());
          }
          return existingClient.focus();
        }
        if (clients.openWindow) {
          return clients.openWindow(urlToOpen);
        }
      })
  );
});

// Handle notification close
self.addEventListener('notificationclose', event => {
  console.log('Notification closed:', event.notification.tag);
});
