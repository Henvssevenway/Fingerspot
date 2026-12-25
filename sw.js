/* ARCO DSP PWA Service Worker
 * Created by H7W
 * Same-origin shell caching only. Firebase, Google APIs, CDN scripts,
 * authentication requests, uploads and other cloud traffic remain network-managed.
 */
const CACHE_PREFIX = 'arco-dsp-';
const SHELL_CACHE = `${CACHE_PREFIX}shell-v4`;
const RUNTIME_CACHE = `${CACHE_PREFIX}runtime-v2`;

// Path ikon sudah diperbarui langsung ke root (tanpa folder /icons/)
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './arco-dsp-icon-192.png',
  './arco-dsp-icon-512.png',
  './arco-dsp-icon-maskable-512.png'
];

// Event Install: simpan app shell ke cache
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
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

// Event Activate: bersihkan cache versi lama
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((key) => key.startsWith(CACHE_PREFIX) && ![SHELL_CACHE, RUNTIME_CACHE].includes(key))
        .map((key) => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

// Event Fetch: network-first untuk HTML, cache-first untuk ikon lokal
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navigasi HTML: network-first agar pembaruan deploy selalu terambil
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

  // Cache-first khusus untuk ikon lokal ARCO DSP di root /Fingerspot/
  if (url.pathname.endsWith('.png') && url.pathname.includes('arco-dsp-icon-')) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(RUNTIME_CACHE);
          await cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        return Response.error();
      }
    })());
  }
});
