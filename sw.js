/* ARCO DSP PWA Service Worker
 * Same-origin shell caching only. Firebase, Google APIs, CDN scripts,
 * authentication requests, uploads and other cloud traffic remain network-managed.
 */
const CACHE_PREFIX = 'arco-dsp-';
const SHELL_CACHE = `${CACHE_PREFIX}shell-v3`;
const RUNTIME_CACHE = `${CACHE_PREFIX}runtime-v1`;
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/arco-dsp-icon-192.png',
  './icons/arco-dsp-icon-512.png',
  './icons/arco-dsp-icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    // Cache the core document and manifest. Missing optional assets must not
    // prevent the worker from installing; they are fetched on demand.
    await Promise.all(APP_SHELL.map(async (url) => {
      try {
        const response = await fetch(url, { cache: 'reload' });
        if (response.ok) await cache.put(url, response);
      } catch (error) {
        console.warn('[ARCO DSP SW] Asset belum dapat dicache:', url, error);
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith(CACHE_PREFIX) && ![SHELL_CACHE, RUNTIME_CACHE].includes(key))
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // HTML navigation: network-first so deployments and live app code stay fresh.
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(SHELL_CACHE);
          await cache.put('./index.html', response.clone());
        }
        return response;
      } catch (error) {
        return (await caches.match('./index.html')) ||
               (await caches.match('./')) ||
               new Response('ARCO DSP sedang offline. Sambungkan internet lalu muat ulang aplikasi.', {
                 status: 503,
                 headers: { 'Content-Type': 'text/plain; charset=utf-8' }
               });
      }
    })());
    return;
  }

  // Cache-first only for local app icons; never intercept API/cloud traffic.
  if (url.pathname.includes('/icons/')) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response && response.ok) {
        const cache = await caches.open(RUNTIME_CACHE);
        await cache.put(request, response.clone());
      }
      return response;
    })());
  }
});
