// Service Worker for Yola AI Info Hub PWA
const CACHE_NAME = 'yola-ai-hub-v5';
const RUNTIME_CACHE = 'yola-runtime-v5';
const ASSETS_TO_CACHE = [
  // Disabled caching - empty array for development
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
  const isStaticAsset = url.origin === self.location.origin &&
    event.request.method === 'GET' &&
    !url.pathname.startsWith('/api/') &&
    /\.(?:css|js|mjs|png|jpe?g|gif|webp|svg|woff2?|ttf|otf)$/i.test(url.pathname);

  if (isStaticAsset) {
    const cachePromise = caches.open(RUNTIME_CACHE);
    const cachedResponsePromise = cachePromise.then(cache => cache.match(event.request));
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
