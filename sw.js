const CACHE_NAME = "el-tiempo-pwa-v46";
const SETTINGS_CACHE = "gatiempo-ajustes";
const APP_SHELL = [
  "./",
  "./styles.css",
  "./manifest.webmanifest",
  "./js/weatherCodes.js",
  "./js/weatherService.js",
  "./js/ambientAudio.js",
  "./js/weatherCat.js",
  "./js/extras.js",
  "./js/sideMenu.js",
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

// Cloudflare redirige /index.html a /. Safari no acepta, en una navegación, una
// respuesta del service worker que venga de una redirección. Por eso nunca
// guardamos ni servimos respuestas redirigidas: las copiamos limpias.
async function cleanResponse(response) {
  if (!response || !response.redirected) return response;
  const body = await response.blob();
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        APP_SHELL.map((url) =>
          fetch(url, { cache: "reload" })
            .then(cleanResponse)
            .then((res) => (res && res.ok ? cache.put(url, res) : null))
            .catch(() => null)
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME && key !== SETTINGS_CACHE)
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

  // Abrir la app (navegación): red primero; sin red, la página guardada.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(cleanResponse)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put("./", copy));
          }
          return response;
        })
        .catch(() =>
          caches
            .match("./")
            .then(cleanResponse)
            .then((cached) => cached || Response.error())
        )
    );
    return;
  }

  // Resto de archivos propios: caché primero y actualización en segundo plano
  event.respondWith(
    caches.match(request).then((cachedRaw) => cleanResponse(cachedRaw)).then((cached) => {
      const networkFetch = fetch(request)
        .then(cleanResponse)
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

// Aviso diario con la app cerrada (Android con la app instalada: Periodic Background Sync)
async function readSettings() {
  const cache = await caches.open(SETTINGS_CACHE);
  const res = await cache.match("./__ajustes__.json");
  return res ? res.json() : null;
}

async function dailyNotice() {
  const cfg = await readSettings();
  if (!cfg || !cfg.enabled || !cfg.city) return;
  const now = new Date();
  const today = now.toLocaleDateString("sv-SE");
  if (cfg.lastSent === today) return;
  const [h, m] = String(cfg.time || "07:30").split(":").map(Number);
  if (now.getHours() * 60 + now.getMinutes() < h * 60 + m) return;

  let body = "Miau. Abre la app para ver el día.";
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${cfg.city.latitude}&longitude=${cfg.city.longitude}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=1&timezone=auto`;
    const d = (await (await fetch(url)).json()).daily;
    const rain = d.precipitation_probability_max[0];
    body = `Miau. Máxima ${Math.round(d.temperature_2m_max[0])}°, mínima ${Math.round(d.temperature_2m_min[0])}°. ${rain >= 50 ? `Paraguas (${rain}%).` : "Sin paraguas."}`;
  } catch (_e) {
    /* sin red: aviso genérico */
  }
  cfg.lastSent = today;
  const cache = await caches.open(SETTINGS_CACHE);
  await cache.put("./__ajustes__.json", new Response(JSON.stringify(cfg), { headers: { "Content-Type": "application/json" } }));
  await self.registration.showNotification(`Gatiempo · ${cfg.city.name}`, { body, icon: "icons/icon-192.png", tag: "aviso-diario" });
}

self.addEventListener("periodicsync", (event) => {
  if (event.tag === "aviso-diario") {
    event.waitUntil(dailyNotice());
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window" }).then((list) =>
      list.length ? list[0].focus() : self.clients.openWindow("./")
    )
  );
});
