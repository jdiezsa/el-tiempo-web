const CACHE_NAME = "el-tiempo-pwa-v26";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.webmanifest",
  "./js/weatherCodes.js",
  "./js/weatherService.js",
  "./js/ambientAudio.js",
  "./js/weatherCat.js",
  "./js/app.js",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./backgrounds/clear-day.jpg",
  "./backgrounds/clear-night.jpg",
  "./backgrounds/cloudy.jpg",
  "./backgrounds/rain.jpg",
  "./backgrounds/storm.jpg",
  "./backgrounds/snow.jpg",
  "./backgrounds/fog.jpg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    // Peticiones externas (Open-Meteo, Nominatim): red directa con respaldo de caché si existe
    event.respondWith(
      fetch(request).catch(() => caches.match(request))
    );
    return;
  }

  // Archivos propios de la app: caché primero y actualización en segundo plano
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
