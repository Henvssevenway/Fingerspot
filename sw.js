/* ARCO DSP PWA Service Worker
 * Created by H7W
 * Same-origin shell caching only. Firebase, Google APIs, CDN scripts,
 * authentication requests, uploads, and cloud traffic remain network-managed.
 */
const CACHE_PREFIX = 'arco-dsp-';
const SHELL_CACHE = `${CACHE_PREFIX}shell-v5`;
const RUNTIME_CACHE = `${CACHE_PREFIX}runtime-v3`;

const SCOPE_URL = self.registration.scope; // e.g. https://domain/Fingerspot/
const resolveScopeUrl = (relativePath) => new URL(relativePath, SCOPE_URL).href;

const APP_SHELL = [
  resolveScopeUrl('./'),
  resolveScopeUrl('index.html'),
  resolveScopeUrl('manifest.webmanifest'),
  resolveScopeUrl('apps-menu.js'),
  resolveScopeUrl('arco-dsp-icon-192.png'),
  resolveScopeUrl('arco-dsp-icon-512.png')
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    await Promise.all(
      APP_SHELL.map(async (assetUrl) => {
        try {
          const response = await fetch(assetUrl, { cache: 'reload' });
          if (response && response.ok) {
            await cache.put(assetUrl, response);
          }
        } catch (error) {
          console.warn('[ARCO DSP SW] Asset belum dapat dicache:', assetUrl, error);
        }
      })
    );
    await self.skipWaiting();
  })());
});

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

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navigasi HTML: network-first agar deploy baru langsung terambil
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const indexUrl = resolveScopeUrl('index.html');
      const rootUrl = resolveScopeUrl('./');
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(SHELL_CACHE);
          await cache.put(indexUrl, response.clone());
        }
        return response;
      } catch (error) {
        return (
          (await caches.match(request)) ||
          (await caches.match(indexUrl)) ||
          (await caches.match(rootUrl)) ||
          new Response(
            'ARCO DSP sedang offline. Sambungkan internet lalu muat ulang aplikasi.',
            {
              status: 503,
              headers: { 'Content-Type': 'text/plain; charset=utf-8' }
            }
          )
        );
      }
    })());
    return;
  }

  // Manifest & apps-menu.js: network-first dengan fallback cache
  const isShellScriptOrManifest =
    url.pathname.endsWith('/manifest.webmanifest') ||
    url.pathname.endsWith('/apps-menu.js');

  if (isShellScriptOrManifest) {
    event.respondWith((async () => {
      const cache = await caches.open(SHELL_CACHE);
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          await cache.put(request.url, response.clone());
        }
        return response;
      } catch (error) {
        return (await cache.match(request.url)) || (await caches.match(request));
      }
    })());
    return;
  }

  // Ikon lokal ARCO DSP: cache-first dengan fallback runtime cache
  if (url.pathname.endsWith('.png') && url.pathname.includes('arco-dsp-icon-')) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(RUNTIME_CACHE);
          await cache.put(request.url, response.clone());
        }
        return response;
      } catch (error) {
        return Response.error();
      }
    })());
  }
});
