/* Menú lateral de ajustes de Gatiempo */
(function (global) {
  const BIG_TEXT_KEY = "weather_app_big_text";
  const KEEP_CACHE = "gatiempo-ajustes"; // aviso diario: no se borra
  let confirmTimer = null;

  const $ = (id) => document.getElementById(id);
  const PROFILE_KEY = "weather_app_profile";
  const EXACT_KEY = "weather_app_exact_point";
  const PERSONAL_KEY = "weather_app_personal";
  const LEVELS = [
    [0, "Gatito"], [50, "Gato curioso"], [150, "Gato de tejado"],
    [300, "Gato veleta"], [600, "Gato meteorólogo"], [1000, "Gran gato del tiempo"],
  ];
  const AVATARS = ["🐾", "🐱", "😺", "🐈", "🐯", "🦁"];
  const REPORTS = [["☀️", "Sol"], ["⛅", "Nubes"], ["🌧️", "Lluvia"], ["⛈️", "Tormenta"], ["❄️", "Nieve"], ["🌫️", "Niebla"], ["💨", "Viento"]];

  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const today = () => new Date().toLocaleDateString("sv-SE");
  const fmtDate = (iso) => new Date(iso).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  /* ---------- Perfil local: nombre, puntos, nivel, fichajes, buzón ---------- */
  function loadProfile() {
    let p = null;
    try { p = JSON.parse(localStorage.getItem(PROFILE_KEY)); } catch (_e) { p = null; }
    if (!p) {
      p = { name: "", avatar: "🐾", points: 0, lastCheckin: "", streak: 0, history: [], reports: [], rating: 0, inbox: [] };
      p.inbox.push({ id: Date.now(), at: new Date().toISOString(), read: false, title: "¡Te damos la bienvenida a Gatiempo!", body: "Ficha cada día para sumar puntos y subir de nivel. Si nos cuentas el tiempo que hace donde estás, también ganas puntos." });
      saveProfile(p);
    }
    return p;
  }
  function saveProfile(p) {
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); } catch (_e) { /* lleno */ }
  }
  function levelOf(points) {
    let i = 0;
    while (i + 1 < LEVELS.length && points >= LEVELS[i + 1][0]) i++;
    return { n: i + 1, name: LEVELS[i][1], from: LEVELS[i][0], to: LEVELS[i + 1] ? LEVELS[i + 1][0] : null };
  }
  function addPoints(p, pts, why) {
    const before = levelOf(p.points).n;
    p.points += pts;
    p.history.unshift({ at: new Date().toISOString(), pts, why });
    p.history = p.history.slice(0, 30);
    const lv = levelOf(p.points);
    if (lv.n > before) {
      p.inbox.unshift({ id: Date.now(), at: new Date().toISOString(), read: false, title: `Subes a nivel ${lv.n}: ${lv.name}`, body: `Ya tienes ${p.points} puntos. Miau.` });
    }
  }

  function renderProfile() {
    const p = loadProfile();
    const lv = levelOf(p.points);
    $("sideAvatar").textContent = p.avatar || "🐾";
    $("sideProfileName").textContent = p.name || "Entrar / Crear perfil";
    $("sideProfileSub").textContent = p.name ? `Nivel ${lv.n} · ${lv.name}` : "Se guarda solo en este móvil";
    $("sideLevelVal").textContent = `Nivel ${lv.n}`;
    $("sideLevelName").textContent = lv.name;
    $("sidePointsVal").textContent = String(p.points);
    const done = p.lastCheckin === today();
    $("sideCheckinVal").textContent = done ? "Fichado" : "Fichar";
    $("sideCheckinSub").textContent = done ? `Racha: ${p.streak} ${p.streak === 1 ? "día" : "días"}` : "+10 puntos";
    $("sideCheckinBtn").classList.toggle("done", done);
    $("sideMailDot").classList.toggle("hidden", !p.inbox.some((m) => !m.read));
    $("sideRateSub").textContent = p.rating ? `Tu nota: ${"★".repeat(p.rating)}${"☆".repeat(5 - p.rating)}` : "Aún sin valorar";
  }

  function checkin() {
    const p = loadProfile();
    if (p.lastCheckin === today()) {
      openSheet("Puntos y nivel", levelSheet());
      return;
    }
    const yesterday = new Date(Date.now() - 864e5).toLocaleDateString("sv-SE");
    p.streak = p.lastCheckin === yesterday ? p.streak + 1 : 1;
    p.lastCheckin = today();
    addPoints(p, 10, "Fichaje diario");
    if (p.streak % 7 === 0) {
      addPoints(p, 20, `Racha de ${p.streak} días`);
      p.inbox.unshift({ id: Date.now() + 1, at: new Date().toISOString(), read: false, title: `¡${p.streak} días seguidos!`, body: "Te llevas 20 puntos extra por la racha." });
    }
    saveProfile(p);
    renderProfile();
    const btn = $("sideCheckinBtn");
    btn.classList.add("pop");
    setTimeout(() => btn.classList.remove("pop"), 600);
  }

  /* ---------- Hoja interior ---------- */
  function openSheet(title, html, bind) {
    $("sideSheetTitle").textContent = title;
    $("sideSheetBody").innerHTML = html;
    $("sideSheet").classList.add("open");
    $("sideSheet").setAttribute("aria-hidden", "false");
    if (bind) bind($("sideSheetBody"));
  }
  function closeSheet() {
    $("sideSheet").classList.remove("open");
    $("sideSheet").setAttribute("aria-hidden", "true");
    renderProfile();
  }

  function profileSheet() {
    const p = loadProfile();
    openSheet("Tu perfil", `
      <label class="sheet-field"><span>Nombre</span><input type="text" id="pfName" maxlength="24" value="${esc(p.name)}" placeholder="¿Cómo te llamas?" /></label>
      <p class="sheet-label">Avatar</p>
      <div class="sheet-avatars">${AVATARS.map((a) => `<button type="button" class="${a === p.avatar ? "on" : ""}" data-av="${a}">${a}</button>`).join("")}</div>
      <button type="button" class="sheet-main" id="pfSave">Guardar</button>
      <p class="sheet-note">Sin contraseña ni cuenta en internet. El perfil, los puntos y el buzón se guardan solo en este móvil. Si borras los datos del navegador o cambias de móvil, se pierden. Las cuentas en la nube llegarán más adelante.</p>`,
      (body) => {
        let av = p.avatar;
        body.querySelectorAll("[data-av]").forEach((b) => b.addEventListener("click", () => {
          av = b.dataset.av;
          body.querySelectorAll("[data-av]").forEach((x) => x.classList.toggle("on", x === b));
        }));
        body.querySelector("#pfSave").addEventListener("click", () => {
          const q = loadProfile();
          q.name = body.querySelector("#pfName").value.trim().slice(0, 24);
          q.avatar = av;
          saveProfile(q);
          closeSheet();
        });
      });
  }

  function inboxSheet() {
    const p = loadProfile();
    const html = p.inbox.length
      ? p.inbox.map((m) => `<article class="sheet-msg ${m.read ? "" : "unread"}"><strong>${esc(m.title)}</strong><p>${esc(m.body)}</p><time>${esc(fmtDate(m.at))}</time></article>`).join("")
      : `<p class="sheet-note">No tienes mensajes.</p>`;
    p.inbox.forEach((m) => (m.read = true));
    saveProfile(p);
    openSheet("Buzón", html + `<p class="sheet-note">Aquí te escribe Gatiempo: niveles, rachas y novedades.</p>`);
  }

  function levelSheet() {
    const p = loadProfile();
    const lv = levelOf(p.points);
    const pct = lv.to ? Math.round(((p.points - lv.from) / (lv.to - lv.from)) * 100) : 100;
    return `
      <div class="sheet-level"><span>🏅</span><strong>Nivel ${lv.n} · ${esc(lv.name)}</strong><em>${p.points} puntos</em></div>
      <div class="sheet-bar"><span style="width:${pct}%"></span></div>
      <p class="sheet-note">${lv.to ? `Te faltan ${lv.to - p.points} puntos para el nivel ${lv.n + 1}.` : "Nivel máximo. Miau."}</p>
      <p class="sheet-label">Cómo ganar puntos</p>
      <ul class="sheet-list"><li>Fichar cada día: +10</li><li>Cada 7 días seguidos: +20</li><li>Contar qué tiempo hace: +5 (hasta 3 al día)</li></ul>
      <p class="sheet-label">Últimos puntos</p>
      <ul class="sheet-list">${p.history.slice(0, 8).map((h) => `<li>+${h.pts} · ${esc(h.why)} <time>${esc(fmtDate(h.at))}</time></li>`).join("") || "<li>Aún nada. Ficha hoy.</li>"}</ul>`;
  }

  function collabSheet() {
    const p = loadProfile();
    const city = global.WeatherApp?.currentCityName?.() || "tu zona";
    const n = p.reports.filter((r) => r.at.slice(0, 10) === today()).length;
    openSheet("¿Qué tiempo hace?", `
      <p class="sheet-note">Dinos qué ves ahora mismo en ${esc(city)}.</p>
      <div class="sheet-reports">${REPORTS.map(([i, l]) => `<button type="button" data-rep="${l}"><span>${i}</span>${l}</button>`).join("")}</div>
      <p class="sheet-note" id="repMsg">${n >= 3 ? "Hoy ya has sumado los puntos. Puedes seguir contando." : `Hoy llevas ${n} de 3 con puntos.`}</p>
      <p class="sheet-label">Lo que has contado</p>
      <ul class="sheet-list" id="repList">${p.reports.slice(0, 6).map((r) => `<li>${esc(r.what)} en ${esc(r.city)} <time>${esc(fmtDate(r.at))}</time></li>`).join("") || "<li>Todavía nada.</li>"}</ul>
      <p class="sheet-note">De momento se guarda en tu móvil. Compartirlo con otros usuarios necesita un servidor: próximamente.</p>`,
      (body) => body.querySelectorAll("[data-rep]").forEach((b) => b.addEventListener("click", () => {
        const q = loadProfile();
        const today3 = q.reports.filter((r) => r.at.slice(0, 10) === today()).length;
        q.reports.unshift({ at: new Date().toISOString(), what: b.dataset.rep, city });
        q.reports = q.reports.slice(0, 50);
        if (today3 < 3) addPoints(q, 5, `Colabora: ${b.dataset.rep}`);
        saveProfile(q);
        collabSheet();
        $("repMsg").textContent = today3 < 3 ? `Gracias. +5 puntos.` : "Gracias. Hoy ya no suma puntos.";
      })));
  }

  function rateSheet() {
    const p = loadProfile();
    openSheet("Valorar Gatiempo", `
      <div class="sheet-stars">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-star="${n}" class="${n <= p.rating ? "on" : ""}" aria-label="${n} estrellas">★</button>`).join("")}</div>
      <label class="sheet-field"><span>¿Qué mejorarías? (opcional)</span><textarea id="rateText" rows="3" maxlength="500"></textarea></label>
      <button type="button" class="sheet-main" id="rateSave">Guardar nota</button>
      <p class="sheet-note" id="rateMsg">Gatiempo no está en ninguna tienda de apps, así que la nota se queda en tu móvil. Si escribes algo, puedes enviarlo por correo.</p>`,
      (body) => {
        let r = p.rating;
        body.querySelectorAll("[data-star]").forEach((b) => b.addEventListener("click", () => {
          r = Number(b.dataset.star);
          body.querySelectorAll("[data-star]").forEach((x) => x.classList.toggle("on", Number(x.dataset.star) <= r));
        }));
        body.querySelector("#rateSave").addEventListener("click", () => {
          const q = loadProfile();
          q.rating = r;
          saveProfile(q);
          const txt = body.querySelector("#rateText").value.trim();
          if (txt) {
            const href = `${$("sideFeedbackLink").getAttribute("href").split("?")[0]}?subject=${encodeURIComponent(`Gatiempo: ${r} estrellas`)}&body=${encodeURIComponent(txt)}`;
            body.querySelector("#rateMsg").innerHTML = `Gracias. <a href="${esc(href)}">Enviar el comentario por correo</a>.`;
          } else {
            body.querySelector("#rateMsg").textContent = "Gracias por la nota. Miau.";
          }
          renderProfile();
        });
      });
  }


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
    renderProfile();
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
    closeSheet();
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

    // Perfil, buzón, nivel, puntos, fichar, colabora y valorar
    renderProfile();
    $("sideProfileBtn").addEventListener("click", profileSheet);
    $("sideMailBtn").addEventListener("click", inboxSheet);
    $("sideLevelBtn").addEventListener("click", () => openSheet("Puntos y nivel", levelSheet()));
    $("sidePointsBtn").addEventListener("click", () => openSheet("Puntos y nivel", levelSheet()));
    $("sideCheckinBtn").addEventListener("click", checkin);
    $("sideCollabBtn").addEventListener("click", collabSheet);
    $("sideRateBtn").addEventListener("click", rateSheet);
    $("sideSheetBack").addEventListener("click", closeSheet);

    // Punto exacto: al activarlo y al abrir la app, usa el GPS
    $("exactPointToggle").checked = readBool(EXACT_KEY);
    $("exactPointToggle").addEventListener("change", (e) => {
      try { localStorage.setItem(EXACT_KEY, JSON.stringify(e.target.checked)); } catch (_e) { /* nada */ }
      if (e.target.checked) $("geoLocationBtn")?.click();
    });
    if (readBool(EXACT_KEY)) setTimeout(() => $("geoLocationBtn")?.click(), 1200);

    // Consejos del gato (personalización): encendido por defecto
    let personal = true;
    try { personal = JSON.parse(localStorage.getItem(PERSONAL_KEY)) !== false; } catch (_e) { personal = true; }
    $("personalToggle").checked = personal;
    $("personalToggle").addEventListener("change", (e) => {
      try { localStorage.setItem(PERSONAL_KEY, JSON.stringify(e.target.checked)); } catch (_e) { /* nada */ }
      document.dispatchEvent(new CustomEvent("gatiempo:prefs"));
    });

    if ($("sideDiaryLink")) $("sideDiaryLink").addEventListener("click", () => close());
    $("sideAboutBtn").addEventListener("click", () => {
      const about = $("sideAbout");
      const show = about.classList.toggle("hidden") === false;
      $("sideAboutBtn").setAttribute("aria-expanded", String(show));
      $("sideAboutBtn").classList.toggle("expanded", show);
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})(window);
