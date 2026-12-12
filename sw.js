/* CleanSync Hotel PWA — offline application files only. */
const CACHE_PREFIX = 'cleansync-hotel:' + encodeURIComponent(new URL('./', self.location.href).pathname) + ':';
const CACHE_NAME = CACHE_PREFIX + '20261212-firebase-v4-offline-close-78407d27';
const SHELL = new URL('./index.html', self.location.href).href;
const ASSETS = ['./index.html', './manifest.json', './icon.svg', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];
const ASSET_URLS = new Set(ASSETS.map(path => new URL(path, self.location.href).href));
const ROOT = new URL('./', self.location.href).href;
self.addEventListener('install', event => {
  // A missing file must fail installation; keep the previous working version.
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
});
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  // Never cache synchronization APIs, webhooks or other sites' responses.
  if (url.origin !== self.location.origin) return;
  url.search = '';
  const canonical = url.href;
  if (event.request.mode === 'navigate' && (canonical === ROOT || canonical === SHELL)) {
    event.respondWith((async () => {
      if (self.navigator && self.navigator.onLine === false) { const cached = await caches.match(SHELL); if (cached) return cached; }
      const abort = new AbortController();
      const timer = setTimeout(() => abort.abort(), 5000);
      try {
        const response = await fetch(event.request, {signal: abort.signal});
        if (response.ok && response.type === 'basic') {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(SHELL, response.clone());
          return response;
        }
        return (await caches.match(SHELL)) || response;
      } catch (error) {
        return (await caches.match(SHELL)) || Response.error();
      } finally { clearTimeout(timer); }
    })());
    return;
  }
  if (ASSET_URLS.has(canonical)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(canonical);
      if (cached) return cached;
      const response = await fetch(event.request);
      if (response.ok && response.type === 'basic') await cache.put(canonical, response.clone());
      return response;
    })());
  }
});
