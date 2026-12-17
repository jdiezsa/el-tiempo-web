/* Menú lateral de ajustes de Gatiempo */
(function (global) {
  const BIG_TEXT_KEY = "weather_app_big_text";
  const KEEP_CACHE = "gatiempo-ajustes"; // aviso diario: no se borra
  let confirmTimer = null;

  const $ = (id) => document.getElementById(id);

  function readBool(key) {
    try { return JSON.parse(localStorage.getItem(key)) === true; } catch (_e) { return false; }
  }

  function applyBigText(on) {
    document.documentElement.classList.toggle("big-text", on);
  }

  function formatBytes(b) {
    if (!b) return "0 KB";
    if (b < 1024 * 1024) return `${Math.max(1, Math.round(b / 1024))} KB`;
    return `${(b / (1024 * 1024)).toLocaleString("es-ES", { maximumFractionDigits: 1 })} MB`;
  }

  async function cacheBytes() {
    if (!("caches" in global)) return 0;
    let total = 0;
    const names = (await caches.keys()).filter((n) => n !== KEEP_CACHE);
    for (const name of names) {
      const cache = await caches.open(name);
      for (const req of await cache.keys()) {
        const res = await cache.match(req);
        if (!res) continue;
        const len = Number(res.headers.get("content-length"));
        total += len > 0 ? len : (await res.clone().blob()).size;
      }
    }
    return total;
  }

  async function refreshCacheSize() {
    const el = $("sideCacheSize");
    try {
      el.textContent = formatBytes(await cacheBytes());
    } catch (_e) {
      el.textContent = "—";
    }
  }

  async function clearCache() {
    const btn = $("sideCacheBtn");
    const label = $("sideCacheSize");
    // Primer toque: pide confirmación en la propia fila. Segundo toque: borra.
    if (!btn.classList.contains("confirm")) {
      btn.classList.add("confirm");
      label.textContent = "Toca otra vez";
      clearTimeout(confirmTimer);
      confirmTimer = setTimeout(() => {
        btn.classList.remove("confirm");
        refreshCacheSize();
      }, 3000);
      return;
    }
    clearTimeout(confirmTimer);
    btn.classList.remove("confirm");
    if ("caches" in global) {
      const names = (await caches.keys()).filter((n) => n !== KEEP_CACHE);
      await Promise.all(names.map((n) => caches.delete(n)));
    }
    label.textContent = "Borrada";
    // Se recarga para volver a descargar la app limpia. El diario y los ajustes no se tocan.
    setTimeout(() => global.location.reload(), 700);
  }

  function syncUnit() {
    const unitBtn = $("unitToggleBtn");
    const active = unitBtn?.querySelector(".unit-pill.active")?.dataset.unit || "C";
    document.querySelectorAll("[data-side-unit]").forEach((b) => {
      const on = b.dataset.sideUnit === active;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", String(on));
    });
  }

  function open() {
    const menu = $("sideMenu");
    const scrim = $("sideScrim");
    scrim.hidden = false;
    requestAnimationFrame(() => {
      menu.classList.add("open");
      scrim.classList.add("open");
    });
    menu.setAttribute("aria-hidden", "false");
    $("menuBtn").setAttribute("aria-expanded", "true");
    document.documentElement.classList.add("menu-open");
    syncUnit();
    refreshCacheSize();
    $("sideCloseBtn").focus();
  }

  function close() {
    const menu = $("sideMenu");
    const scrim = $("sideScrim");
    menu.classList.remove("open");
    scrim.classList.remove("open");
    menu.setAttribute("aria-hidden", "true");
    $("menuBtn").setAttribute("aria-expanded", "false");
    document.documentElement.classList.remove("menu-open");
    setTimeout(() => { if (!menu.classList.contains("open")) scrim.hidden = true; }, 300);
  }

  function init() {
    if (!$("sideMenu")) return;
    applyBigText(readBool(BIG_TEXT_KEY));
    $("bigTextToggle").checked = readBool(BIG_TEXT_KEY);

    $("menuBtn").addEventListener("click", open);
    $("sideCloseBtn").addEventListener("click", close);
    $("sideScrim").addEventListener("click", close);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && $("sideMenu").classList.contains("open")) close();
    });

    // Deslizar hacia la izquierda cierra el menú
    let startX = null;
    $("sideMenu").addEventListener("touchstart", (e) => { startX = e.touches[0].clientX; }, { passive: true });
    $("sideMenu").addEventListener("touchend", (e) => {
      if (startX !== null && startX - e.changedTouches[0].clientX > 60) close();
      startX = null;
    });

    document.querySelectorAll("[data-side-unit]").forEach((b) =>
      b.addEventListener("click", () => {
        const unitBtn = $("unitToggleBtn");
        const active = unitBtn.querySelector(".unit-pill.active")?.dataset.unit;
        if (active !== b.dataset.sideUnit) unitBtn.click();
        syncUnit();
      })
    );

    $("sideCacheBtn").addEventListener("click", clearCache);

    $("bigTextToggle").addEventListener("change", (e) => {
      try { localStorage.setItem(BIG_TEXT_KEY, JSON.stringify(e.target.checked)); } catch (_e) { /* nada */ }
      applyBigText(e.target.checked);
    });

    $("sideShareBtn").addEventListener("click", async () => {
      const url = global.location.href.split("#")[0];
      try {
        if (navigator.share) await navigator.share({ title: "Gatiempo", text: "La app del tiempo con gato", url });
        else {
          await navigator.clipboard.writeText(url);
          $("sideShareBtn").querySelector("span").textContent = "Enlace copiado";
          setTimeout(() => ($("sideShareBtn").querySelector("span").textContent = "Compartir Gatiempo"), 2000);
        }
      } catch (_e) { /* cancelado */ }
    });

    $("sideAboutBtn").addEventListener("click", () => {
      const about = $("sideAbout");
      const show = about.classList.toggle("hidden") === false;
      $("sideAboutBtn").setAttribute("aria-expanded", String(show));
      $("sideAboutBtn").classList.toggle("expanded", show);
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})(window);
