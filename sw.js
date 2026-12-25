/* ARCO DSP PWA shell worker.
   The live attendance/Firebase data is never cached by this worker. */
const CACHE_NAME = 'arco-dsp-shell-v1';
const APP_ROOT = new URL('./', self.registration.scope).href;
const PRECACHE = [
  APP_ROOT,
  new URL('./manifest.webmanifest', self.registration.scope).href,
  new URL('./icons/arco-dsp-icon-192.png', self.registration.scope).href,
  new URL('./icons/arco-dsp-icon-512.png', self.registration.scope).href
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith('arco-dsp-') && key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navigation: try live site first, then use the last saved app shell if offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => (await caches.match(request)) || (await caches.match(APP_ROOT)) || Response.error())
    );
    return;
  }

  // Cache only the install metadata and app icons; do not cache live attendance records.
  if (url.pathname.endsWith('/manifest.webmanifest') || /\/icons\/arco-dsp-icon-(192|512)\.png$/.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then(cached => cached || fetch(request).then(response => {
        if (response && response.ok) caches.open(CACHE_NAME).then(cache => cache.put(request, response.clone()));
        return response;
      }))
    );
  }
});
