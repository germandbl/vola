// Cambiar la versión borra la caché vieja en el próximo activate.
const CACHE_NAME = "vola-v1";
const OFFLINE_URL = "/sin-conexion";
const PRECACHED_URLS = [OFFLINE_URL, "/icon-192.png", "/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHED_URLS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(cacheNames.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name))),
      )
      .then(() => self.clients.claim()),
  );
});

// Los archivos de /_next/static llevan un hash en el nombre y nunca cambian: se sirven desde la caché.
function isImmutableAsset(url) {
  return url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/_next/image");
}

async function serveFromCacheFirst(request) {
  const cachedResponse = await caches.match(request);
  if (cachedResponse) return cachedResponse;
  const networkResponse = await fetch(request);
  if (networkResponse.ok) {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(request, networkResponse.clone());
  }
  return networkResponse;
}

// Las páginas siempre van a la red porque tienen datos de pedidos y efectivo que no deben quedar viejos.
// Solo si no hay conexión se muestra la página sin conexión.
async function serveNavigation(request) {
  try {
    return await fetch(request);
  } catch {
    return caches.match(OFFLINE_URL);
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(serveNavigation(request));
    return;
  }
  if (isImmutableAsset(url)) {
    event.respondWith(serveFromCacheFirst(request));
  }
});
