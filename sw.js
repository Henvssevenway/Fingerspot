/* H7W Portal Service Worker
 * Cache hanya app shell. Jangan cache data absensi/API/auth yang bersifat privat.
 */
const CACHE_PREFIX = "h7w-portal-";
const SHELL_CACHE = `${CACHE_PREFIX}shell-v2`;
const APP_SHELL = [
  "/Fingerspot/",
  "/Fingerspot/index.html",
  "/Fingerspot/manifest.webmanifest",
  "/Fingerspot/arco-dsp-icon-192.png",
  "/Fingerspot/arco-dsp-icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    await Promise.all(APP_SHELL.map(async (url) => {
      try {
        const response = await fetch(url, { cache: "reload" });
        if (response.ok) await cache.put(url, response);
      } catch (error) {
        console.warn("[H7W Portal SW] Tidak dapat cache:", url, error);
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith(CACHE_PREFIX) && key !== SHELL_CACHE)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Hanya navigasi dokumen yang diberi fallback offline.
  if (request.mode === "navigate" &&
      url.pathname.startsWith("/Fingerspot/")) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(SHELL_CACHE);
          await cache.put("/Fingerspot/index.html", response.clone());
        }
        return response;
      } catch (error) {
        return (await caches.match("/Fingerspot/index.html")) ||
          (await caches.match("/Fingerspot/")) ||
          new Response("H7W Portal sedang offline. Sambungkan internet lalu muat ulang.",
            { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      }
    })());
  }
});
