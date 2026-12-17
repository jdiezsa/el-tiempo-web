const CACHE_NAME = "el-tiempo-pwa-v30";
const SETTINGS_CACHE = "gatiempo-ajustes";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.webmanifest",
  "./js/weatherCodes.js",
  "./js/weatherService.js",
  "./js/ambientAudio.js",
  "./js/weatherCat.js",
  "./js/extras.js",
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

// Aviso de lluvia en la próxima hora (como mucho uno cada 2 h)
async function rainNotice() {
  const cfg = await readSettings();
  if (!cfg || !cfg.rainAlert || !cfg.city) return;
  if (Date.now() - (cfg.rainLastAt || 0) < 2 * 60 * 60 * 1000) return;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${cfg.city.latitude}&longitude=${cfg.city.longitude}&minutely_15=precipitation&forecast_minutely_15=5&timezone=auto`;
  const mm = (await (await fetch(url)).json()).minutely_15.precipitation;
  if (mm[0] >= 0.1) return;
  const i = mm.findIndex((v) => v >= 0.1);
  if (i < 1) return;
  cfg.rainLastAt = Date.now();
  const cache = await caches.open(SETTINGS_CACHE);
  await cache.put("./__ajustes__.json", new Response(JSON.stringify(cfg), { headers: { "Content-Type": "application/json" } }));
  await self.registration.showNotification(`Gatiempo · ${cfg.city.name}`, {
    body: `Miau. Lluvia en unos ${i * 15} min. Paraguas.`,
    icon: "icons/icon-192.png",
    tag: "aviso-lluvia",
  });
}

self.addEventListener("periodicsync", (event) => {
  if (event.tag === "aviso-diario") {
    event.waitUntil(Promise.allSettled([dailyNotice(), rainNotice()]));
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window" }).then((list) =>
      list.length ? list[0].focus() : self.clients.openWindow("./index.html")
    )
  );
});
