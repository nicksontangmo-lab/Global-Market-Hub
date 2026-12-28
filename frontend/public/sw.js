const CACHE_NAME = 'gmh-shell-v7';
const APP_SHELL = ['/','/manifest.webmanifest','/icon.svg','/logo.svg'];
const MAX_CACHED_ASSETS = 40;

async function cacheAsset(cache, request, response) {
  await cache.put(request, response);
  const assets = (await cache.keys()).filter(key => new URL(key.url).pathname.startsWith('/assets/'));
  const excess = assets.length - MAX_CACHED_ASSETS;
  if (excess > 0) await Promise.all(assets.slice(0, excess).map(key => cache.delete(key)));
}

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith('gmh-shell-') && key !== CACHE_NAME).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(new Request(request, { cache: 'no-store' }));
        if (response.ok && response.headers.get('content-type')?.includes('text/html')) {
          await caches.open(CACHE_NAME).then(cache => cache.put('/', response.clone()));
        }
        return response;
      } catch {
        return (await caches.match(request)) || (await caches.match('/'));
      }
    })());
    return;
  }
  if (!url.pathname.startsWith('/assets/')) return;
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (response.ok) {
      const cachedResponse = response.clone();
      caches.open(CACHE_NAME).then(cache => cacheAsset(cache, request, cachedResponse)).catch(() => {});
    }
    return response;
  })));
});
