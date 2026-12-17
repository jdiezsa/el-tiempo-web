/* Extras de Gatiempo: gato narrador, escapada de finde, diario, aviso diario y avisos AEMET */
(function (global) {
  const WeatherApp = (global.WeatherApp = global.WeatherApp || {});

  const KEYS = {
    diary: "weather_app_diary",
    yearAgo: "weather_app_year_ago",
    notify: "weather_app_notify",
    notifySent: "weather_app_notify_sent",
    aemetKey: "weather_app_aemet_key",
    rainAlert: "weather_app_rain_alert",
  };
  const SETTINGS_CACHE = "gatiempo-ajustes";
  const SETTINGS_URL = "./__ajustes__.json";

  // Destinos de escapada (coordenadas del centro urbano)
  const DESTINOS = [
    ["Segovia", 40.948, -4.118], ["Ávila", 40.656, -4.700], ["Toledo", 39.863, -4.027],
    ["Cuenca", 40.070, -2.137], ["Sigüenza", 41.068, -2.643], ["Aranjuez", 40.032, -3.604],
    ["Salamanca", 40.965, -5.664], ["Valladolid", 41.652, -4.724], ["Burgos", 42.344, -3.697],
    ["Soria", 41.766, -2.479], ["Zaragoza", 41.649, -0.889], ["Teruel", 40.346, -1.106],
    ["Albarracín", 40.408, -1.444], ["Valencia", 39.470, -0.376], ["Peñíscola", 40.358, 0.406],
    ["Alicante", 38.345, -0.481], ["Benidorm", 38.540, -0.131], ["Jávea", 38.789, 0.166],
    ["Murcia", 37.992, -1.131], ["Cartagena", 37.606, -0.986], ["Almería", 36.834, -2.464],
    ["Cabo de Gata", 36.775, -2.115], ["Granada", 37.177, -3.599], ["Nerja", 36.758, -3.875],
    ["Málaga", 36.721, -4.421], ["Ronda", 36.742, -5.167], ["Marbella", 36.510, -4.886],
    ["Córdoba", 37.888, -4.779], ["Sevilla", 37.389, -5.984], ["Cádiz", 36.527, -6.289],
    ["Tarifa", 36.014, -5.604], ["Conil", 36.277, -6.088], ["Huelva", 37.261, -6.945],
    ["Mérida", 38.916, -6.344], ["Cáceres", 39.475, -6.372], ["Trujillo", 39.460, -5.882],
    ["Plasencia", 40.030, -6.090], ["Badajoz", 38.879, -6.970], ["Ciudad Real", 38.986, -3.927],
    ["Jaén", 37.779, -3.785], ["Úbeda", 38.013, -3.370], ["Albacete", 38.994, -1.858],
    ["Barcelona", 41.387, 2.169], ["Sitges", 41.235, 1.811], ["Tarragona", 41.119, 1.245],
    ["Girona", 41.979, 2.821], ["Cadaqués", 42.289, 3.278], ["Lleida", 41.614, 0.627],
    ["Huesca", 42.136, -0.409], ["Jaca", 42.570, -0.549], ["Pamplona", 42.812, -1.646],
    ["San Sebastián", 43.318, -1.981], ["Bilbao", 43.263, -2.935], ["Vitoria", 42.847, -2.673],
    ["Logroño", 42.462, -2.445], ["Santander", 43.462, -3.810], ["Santillana del Mar", 43.389, -4.107],
    ["Oviedo", 43.361, -5.849], ["Gijón", 43.532, -5.661], ["Llanes", 43.420, -4.756],
    ["León", 42.598, -5.567], ["Astorga", 42.458, -6.056], ["Ponferrada", 42.546, -6.598],
    ["Lugo", 43.012, -7.556], ["A Coruña", 43.362, -8.411], ["Santiago", 42.878, -8.544],
    ["Vigo", 42.240, -8.720], ["Pontevedra", 42.431, -8.644], ["Ourense", 42.336, -7.864],
    ["Zamora", 41.503, -5.744], ["Palencia", 42.010, -4.528], ["Guadalajara", 40.633, -3.167],
    ["Navacerrada", 40.727, -4.012], ["Palma", 39.570, 2.650], ["Ibiza", 38.907, 1.432],
  ];

  let ctx = null; // { getState, cat, service, codes, escapeHtml }
  const el = {};
  let narrationText = "";
  let lastEscapeKey = "";
  let aemetCache = { key: "", at: 0, alerts: [] };

  function load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (_e) {
      return fallback;
    }
  }
  function save(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_e) {
      /* almacenamiento lleno o privado */
    }
  }
  const esc = (s) => (ctx ? ctx.escapeHtml(s) : String(s));
  const mm = (v) => Number(v).toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const mm1 = (v) => Number(v).toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const hhmm = (iso) => (String(iso).split("T")[1] || "").slice(0, 5);
  const fmtT = (c) => ctx.service.formatTemp(c, ctx.getState().unit);

  function addDays(isoDay, n) {
    const d = new Date(`${isoDay}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function dayLabel(isoDay) {
    return new Date(`${isoDay}T12:00:00Z`).toLocaleDateString("es-ES", {
      weekday: "long",
      day: "numeric",
      timeZone: "UTC",
    });
  }
  function nowIndex(weather) {
    const prefix = (weather.current.time || "").slice(0, 13);
    return Math.max(0, (weather.hourly.time || []).findIndex((t) => t.startsWith(prefix)));
  }


  /* ---------- 0. Humor del gato según el tiempo ---------- */
  const JOKES = {
    storm: [
      "Truenos. Yo me meto debajo de la cama, tú haz lo que quieras.",
      "Tormenta a la vista. Hoy el sofá es zona protegida.",
      "Rayos fuera. Plan de hoy: manta y serie.",
    ],
    rainNow: [
      "Llueve. Los gatos no salimos con esto, y tú tampoco deberías.",
      "Agua por todas partes. Mi pelo y yo nos quedamos dentro.",
      "Día de paraguas y de mirar por la ventana.",
    ],
    rainSoon: [
      "Huele a lluvia. Mis bigotes no fallan.",
      "Se viene agua. Ve sacando el paraguas del armario.",
      "Ahora no llueve. Luego sí. No digas que no te avisé.",
    ],
    snow: [
      "Nieva. Bonito de ver, horrible de pisar.",
      "Copos fuera. Yo, gorro y manta.",
      "Nieve. Si coges el coche, despacito.",
    ],
    fog: [
      "Niebla. No veo ni la farola de enfrente.",
      "Hoy el mundo está en modo borroso. Luces cortas.",
      "Niebla cerrada. Buen día para no perderse.",
    ],
    windy: [
      "Viento fuerte. Sujeta el tendedero y el sombrero.",
      "Sopla tanto que casi me lleva. Ojo con las macetas.",
      "Día de pelos de loco. Mejor coleta.",
    ],
    hot: [
      "Calor de horno. Yo me tumbo en las baldosas.",
      "Hoy se fríe un huevo en el capó. Agua y sombra.",
      "Calor de verdad. Persianas abajo a mediodía.",
    ],
    cold: [
      "Frío de narices. Yo no salgo de la manta.",
      "Hace un frío que pela. Bufanda, guantes y paciencia.",
      "Escarcha casi segura. Rasca el coche con tiempo.",
    ],
    clearDay: [
      "Sol y cielo limpio. Hoy no hay excusa para no salir.",
      "Día de terraza. Yo me pido la silla del sol.",
      "Cielo azul. Ni una nube a la que echarle la culpa.",
    ],
    clearNight: [
      "Noche despejada. Buen rato para mirar estrellas.",
      "Cielo limpio esta noche. Fresco al salir.",
      "Noche tranquila. Yo me voy a dormir, tú verás.",
    ],
    cloudy: [
      "Gris y sin prisa. Día de café largo.",
      "Nublado. Ni frío ni calor, ni fu ni fa.",
      "Cielo de algodón. No llueve, pero se lo está pensando.",
    ],
  };

  function moodOf(weather, rainSoonMin) {
    const c = weather.current;
    const code = Number(c.weather_code || 0);
    const t = Number(c.apparent_temperature ?? c.temperature_2m);
    const wind = Math.max(Number(c.wind_speed_10m || 0), Number(c.wind_gusts_10m || 0) * 0.7);
    if (code >= 95) return "storm";
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || Number(c.precipitation || 0) > 0 || rainSoonMin === 0) return "rainNow";
    if (typeof rainSoonMin === "number") return "rainSoon";
    if (code === 45 || code === 48) return "fog";
    if (wind >= 40) return "windy";
    if (t >= 32) return "hot";
    if (t <= 3) return "cold";
    if (code <= 1) return c.is_day ? "clearDay" : "clearNight";
    return "cloudy";
  }

  // Misma frase todo el día para el mismo tiempo; cambia al cambiar el tiempo
  function jokeFor(mood, isoDay) {
    const list = JOKES[mood] || JOKES.cloudy;
    const n = Number(String(isoDay).replace(/-/g, "")) || 0;
    return list[n % list.length];
  }

  /* ---------- 1. El gato cuenta el día ---------- */
  function buildNarration(weather, rainSoonMin) {
    const { hourly, daily } = weather;
    const s = ctx.service;
    const i0 = nowIndex(weather);
    const today = (weather.current.time || "").slice(0, 10);
    const parts = [];

    // Lluvia: primero lo inmediato, luego las próximas 12 h
    const probs = hourly.precipitation_probability || [];
    let rainIdx = -1;
    for (let i = i0; i < Math.min(probs.length, i0 + 12); i++) {
      if (Number(probs[i]) >= 50) { rainIdx = i; break; }
    }
    if (typeof rainSoonMin === "number" && rainSoonMin === 0) parts.push("Está lloviendo. Paraguas.");
    else if (typeof rainSoonMin === "number") parts.push(`Lluvia en unos ${rainSoonMin} min.`);
    else if (rainIdx === i0) parts.push("Paraguas ya.");
    else if (rainIdx > i0) parts.push(`Paraguas desde las ${hhmm(hourly.time[rainIdx])}.`);
    else parts.push("Hoy no hace falta paraguas.");

    // Temperatura: máxima del día y a qué hora
    let maxIdx = -1;
    for (let i = 0; i < hourly.time.length; i++) {
      if (!hourly.time[i].startsWith(today)) continue;
      if (maxIdx < 0 || hourly.temperature_2m[i] > hourly.temperature_2m[maxIdx]) maxIdx = i;
    }
    const outfit = s.buildOutfitAdvice(weather)[0];
    if (maxIdx >= 0 && maxIdx >= i0) {
      parts.push(`Máxima de ${fmtT(hourly.temperature_2m[maxIdx])} a las ${hhmm(hourly.time[maxIdx])}${outfit ? `. ${outfit.label}` : ""}.`);
    } else {
      // La máxima ya pasó: cuánto bajará esta noche (hasta las 8:00 de mañana)
      let low = null;
      const tomorrow8 = `${addDays(today, 1)}T08`;
      for (let i = i0; i < hourly.time.length && hourly.time[i] < tomorrow8; i++) {
        if (low === null || hourly.temperature_2m[i] < low) low = hourly.temperature_2m[i];
      }
      if (low !== null) parts.push(`Esta noche baja a ${fmtT(low)}${outfit ? `. ${outfit.label}` : ""}.`);
    }

    // Mejor hora para salir
    const win = s.buildActivityWindows(weather);
    if (win.sport && win.sport.score >= 6 && win.sport.timeRange !== "—") {
      const startH = Number(win.sport.timeRange.slice(0, 2));
      const nowH = Number(hhmm(weather.current.time).slice(0, 2));
      parts.push(`${startH < nowH ? "Mañana, sal" : "Sal"} de ${win.sport.timeRange.replace(" – ", " a ")}.`);
    }

    // Mañana
    const tMax = Number(daily.temperature_2m_max[1]);
    const dMax = tMax - Number(daily.temperature_2m_max[0]);
    if (Number(daily.precipitation_probability_max[1]) >= 60) parts.push("Mañana llueve.");
    else if (dMax >= 3) parts.push(`Mañana ${Math.round(dMax)}° más.`);
    else if (dMax <= -3) parts.push(`Mañana ${Math.round(-dMax)}° menos.`);

    const mood = moodOf(weather, rainSoonMin);
    return { mood, text: `${jokeFor(mood, today)} ${parts.slice(0, 4).join(" ")}` };
  }

  function renderNarration(weather, rainSoonMin) {
    if (!el.catNarration) return;
    const n = buildNarration(weather, rainSoonMin);
    narrationText = n.text;
    el.catNarration.textContent = narrationText;
    el.catNarration.dataset.mood = n.mood;
    if (ctx.cat && ctx.cat.setNarration) ctx.cat.setNarration(narrationText);
    if (ctx.cat && ctx.cat.setJokes) ctx.cat.setJokes(JOKES[n.mood]);
    writeSettingsForWorker();
  }

  /* ---------- 2. ¿Adónde me escapo el finde? ---------- */
  function haversineKm(a, b, c, d) {
    const R = 6371;
    const toR = (x) => (x * Math.PI) / 180;
    const dLat = toR(c - a);
    const dLon = toR(d - b);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a)) * Math.cos(toR(c)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  // Coche: distancia por carretera ≈ 1,25 × línea recta, a 90 km/h de media
  const roadMinutes = (km) => Math.round(((km * 1.25) / 90) * 60);
  const fmtDrive = (min) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")} min`);

  function weekendDays(todayIso) {
    const dow = new Date(`${todayIso}T12:00:00Z`).getUTCDay();
    if (dow === 6) return [todayIso, addDays(todayIso, 1)];
    if (dow === 0) return [todayIso];
    const sat = addDays(todayIso, 6 - dow);
    return [sat, addDays(sat, 1)];
  }

  function scoreDay(tmax, pprob, psum, wind) {
    const raw = 100 - Math.abs(tmax - 22) * 3 - pprob * 0.4 - psum * 3 - Math.max(0, wind - 25);
    return Math.max(0, Math.min(100, Math.round(raw)));
  }

  function demoDaily(lat, lon, n) {
    const seed = Math.abs(Math.round(lat * 37 + lon * 53));
    const out = { weather_code: [], temperature_2m_max: [], precipitation_probability_max: [], precipitation_sum: [], wind_speed_10m_max: [] };
    for (let i = 0; i < n; i++) {
      const k = (seed + i * 7) % 10;
      out.weather_code.push([0, 1, 2, 3, 61, 0, 1, 80, 2, 0][k]);
      out.temperature_2m_max.push(10 + ((seed + i * 3) % 14) + (40 - lat) * 0.8);
      out.precipitation_probability_max.push([5, 10, 20, 35, 80, 0, 15, 65, 25, 5][k]);
      out.precipitation_sum.push([0, 0, 0, 0.4, 6, 0, 0, 3, 0.2, 0][k]);
      out.wind_speed_10m_max.push(8 + ((seed + i) % 28));
    }
    return out;
  }

  async function fetchDailyMany(points, days, demo) {
    if (demo) return points.map((p) => demoDaily(p.lat, p.lon, days.length));
    const params = new URLSearchParams({
      latitude: points.map((p) => p.lat.toFixed(3)).join(","),
      longitude: points.map((p) => p.lon.toFixed(3)).join(","),
      daily: "weather_code,temperature_2m_max,precipitation_probability_max,precipitation_sum,wind_speed_10m_max",
      timezone: "Europe/Madrid",
      start_date: days[0],
      end_date: days[days.length - 1],
    });
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return (Array.isArray(data) ? data : [data]).map((d) => d.daily);
  }

  async function renderEscape(force) {
    const st = ctx.getState();
    if (!el.escapeList || !st.weather) return;
    const home = st.currentCity;
    const today = (st.weather.current.time || "").slice(0, 10);
    const days = weekendDays(today);
    const key = `${home.id}|${days.join(",")}|${st.demoMode}|${st.unit}`;
    if (!force && key === lastEscapeKey) return;
    lastEscapeKey = key;

    const near = DESTINOS.map(([name, lat, lon]) => {
      const km = haversineKm(home.latitude, home.longitude, lat, lon);
      return { name, lat, lon, km, min: roadMinutes(km) };
    }).filter((d) => d.km >= 25 && d.min <= 180);

    const when = days.length === 2 ? `${dayLabel(days[0])} y ${dayLabel(days[1])}` : dayLabel(days[0]);
    el.escapeSubtitle.textContent = `${when} · destinos a menos de 3 h en coche`;
    if (!near.length) {
      el.escapeList.innerHTML = `<p class="escape-empty">No tengo destinos a menos de 3 h de ${esc(home.name)}. Solo funciona desde España peninsular y Baleares.</p>`;
      return;
    }
    el.escapeList.innerHTML = `<p class="escape-empty">El gato está mirando ${near.length} destinos…</p>`;

    try {
      const points = [{ lat: home.latitude, lon: home.longitude }, ...near];
      const daily = await fetchDailyMany(points, days, st.demoMode);
      if (key !== lastEscapeKey) return;
      const rate = (d) => {
        const n = d.temperature_2m_max.length;
        let sc = 0;
        for (let i = 0; i < n; i++) {
          sc += scoreDay(d.temperature_2m_max[i], d.precipitation_probability_max[i] || 0, d.precipitation_sum[i] || 0, d.wind_speed_10m_max[i] || 0);
        }
        return {
          score: Math.round(sc / n),
          tmax: Math.max(...d.temperature_2m_max),
          rain: Math.max(...d.precipitation_probability_max.map((x) => x || 0)),
          code: d.weather_code[0],
        };
      };
      const homeR = rate(daily[0]);
      const ranked = near
        .map((d, i) => ({ ...d, ...rate(daily[i + 1]) }))
        .sort((a, b) => b.score - a.score || a.min - b.min)
        .slice(0, 5);

      const best = ranked[0];
      const verdict =
        best.score - homeR.score >= 10
          ? `Merece la pena salir. ${esc(best.name)}: ${best.score}/100. ${esc(home.name)}: ${homeR.score}/100.`
          : `Quédate: en ${esc(home.name)} tienes ${homeR.score}/100. Si sales, ${esc(best.name)} (${best.score}/100).`;

      el.escapeList.innerHTML =
        `<p class="escape-verdict">${verdict}</p>` +
        ranked
          .map((d, idx) => {
            const meta = ctx.codes.getWeatherMeta(d.code, true);
            return `
            <div class="escape-row ${idx === 0 ? "winner" : ""}">
              <span class="escape-rank">${idx + 1}</span>
              <div class="escape-main">
                <span class="escape-name">${esc(d.name)}</span>
                <span class="escape-meta">${fmtDrive(d.min)} · ${Math.round(d.km * 1.25)} km · ${esc(meta.label)}</span>
              </div>
              <span class="escape-temp">${esc(fmtT(d.tmax))}</span>
              <span class="escape-rain">💧${Math.round(d.rain)}%</span>
              <span class="escape-score">${d.score}</span>
            </div>`;
          })
          .join("");
    } catch (_e) {
      if (key === lastEscapeKey) {
        lastEscapeKey = "";
        el.escapeList.innerHTML = `<p class="escape-empty">No he podido consultar los destinos. Prueba otra vez.</p>`;
      }
    }
  }

  /* ---------- 3. Diario del tiempo ---------- */
  function recordDiary(st) {
    const w = st.weather;
    if (!w || w.source !== "live") return;
    const all = load(KEYS.diary, {});
    const c = st.currentCity;
    const entry = all[c.id] || { name: c.name, days: {} };
    entry.name = c.name;
    const today = (w.current.time || "").slice(0, 10);
    if (w.yesterday && w.yesterday.time) {
      entry.days[w.yesterday.time] = {
        max: w.yesterday.max, min: w.yesterday.min,
        rain: w.yesterday.rain, code: w.yesterday.weather_code, src: "real",
      };
    }
    const prev = entry.days[today];
    if (!prev || prev.src !== "real") {
      entry.days[today] = {
        max: w.daily.temperature_2m_max[0], min: w.daily.temperature_2m_min[0],
        rain: w.daily.precipitation_sum ? w.daily.precipitation_sum[0] : null,
        code: w.daily.weather_code[0], src: "previsto",
      };
    }
    // Máximo unos 3 años por ciudad
    const keys = Object.keys(entry.days).sort();
    keys.slice(0, Math.max(0, keys.length - 1100)).forEach((k) => delete entry.days[k]);
    all[c.id] = entry;
    save(KEYS.diary, all);
  }

  async function yearAgoValue(city, isoDay, demo) {
    const own = (load(KEYS.diary, {})[city.id] || { days: {} }).days[isoDay];
    if (own) return { ...own, from: "tu diario" };
    const cache = load(KEYS.yearAgo, {});
    const ck = `${city.id}|${isoDay}`;
    if (cache[ck]) return { ...cache[ck], from: "archivo" };
    if (demo) return null;
    const params = new URLSearchParams({
      latitude: String(city.latitude), longitude: String(city.longitude),
      start_date: isoDay, end_date: isoDay, timezone: "auto",
      daily: "temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code",
    });
    const res = await fetch(`https://archive-api.open-meteo.com/v1/archive?${params}`);
    if (!res.ok) return null;
    const d = (await res.json()).daily;
    if (!d || d.temperature_2m_max[0] == null) return null;
    const v = { max: d.temperature_2m_max[0], min: d.temperature_2m_min[0], rain: d.precipitation_sum[0], code: d.weather_code[0] };
    cache[ck] = v;
    const ks = Object.keys(cache);
    if (ks.length > 60) delete cache[ks[0]];
    save(KEYS.yearAgo, cache);
    return { ...v, from: "archivo" };
  }

  async function renderDiary() {
    const st = ctx.getState();
    if (!el.diaryTable || !st.weather) return;
    const c = st.currentCity;
    const entry = load(KEYS.diary, {})[c.id];
    const dates = entry ? Object.keys(entry.days).sort().reverse() : [];
    const today = (st.weather.current.time || "").slice(0, 10);

    if (!dates.length) {
      el.diarySubtitle.textContent = st.demoMode
        ? "En modo demo no se guarda nada"
        : `Empieza a guardar hoy en ${c.name}`;
      el.diaryTable.innerHTML = "";
    } else {
      const first = new Date(`${dates[dates.length - 1]}T12:00:00Z`).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
      el.diarySubtitle.textContent = `${dates.length} días guardados en ${c.name} desde el ${first}`;
      const rows = dates.slice(0, 10).map((d) => {
        const v = entry.days[d];
        const icon = ctx.codes.getWeatherIconSvg(Number(v.code) || 0, true, 20);
        const rain = v.rain == null ? "—" : `${mm(v.rain)} mm`;
        return `<tr class="${v.src === "previsto" ? "is-forecast" : ""}">
          <td>${esc(new Date(`${d}T12:00:00Z`).toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }))}</td>
          <td class="diary-icon">${icon}</td><td>${esc(fmtT(v.max))}</td><td>${esc(fmtT(v.min))}</td><td>${rain}</td></tr>`;
      });
      el.diaryTable.innerHTML = `<thead><tr><th>Día</th><th></th><th>Máx.</th><th>Mín.</th><th>Lluvia</th></tr></thead><tbody>${rows.join("")}</tbody>`;
    }

    // Comparación con el mismo día del año pasado
    const ago = addDays(today, -365);
    el.diaryYearAgo.textContent = "";
    try {
      const v = await yearAgoValue(c, ago, st.demoMode);
      if (!v || ctx.getState().currentCity.id !== c.id) return;
      const rain = v.rain ? `${mm(v.rain)} mm de lluvia` : "sin lluvia";
      el.diaryYearAgo.textContent = `Hoy, máxima de ${fmtT(st.weather.daily.temperature_2m_max[0])}. Hace un año: ${fmtT(v.max)} y ${rain} (${v.from}).`;
    } catch (_e) {
      /* sin archivo: no se muestra */
    }
  }

  function exportDiary() {
    const all = load(KEYS.diary, {});
    const lines = ["ciudad;fecha;max;min;lluvia_mm;codigo;tipo"];
    Object.values(all).forEach((e) => {
      Object.keys(e.days).sort().forEach((d) => {
        const v = e.days[d];
        lines.push([e.name, d, v.max, v.min, v.rain ?? "", v.code, v.src].join(";"));
      });
    });
    const blob = new Blob([`\ufeff${lines.join("\n")}`], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "diario-gatiempo.csv";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ---------- 4. Aviso diario a hora fija ---------- */
  function notifySettings() {
    return load(KEYS.notify, { enabled: false, time: "07:30" });
  }

  async function writeSettingsForWorker() {
    if (!("caches" in global)) return;
    const st = ctx.getState();
    const body = JSON.stringify({
      ...notifySettings(),
      rainAlert: rainAlertSettings().enabled,
      city: st.currentCity ? { name: st.currentCity.name, latitude: st.currentCity.latitude, longitude: st.currentCity.longitude } : null,
      lastSent: load(KEYS.notifySent, ""),
    });
    try {
      const cache = await caches.open(SETTINGS_CACHE);
      await cache.put(SETTINGS_URL, new Response(body, { headers: { "Content-Type": "application/json" } }));
    } catch (_e) {
      /* sin caché */
    }
  }

  async function showDailyNotification() {
    const today = new Date().toLocaleDateString("sv-SE");
    if (load(KEYS.notifySent, "") === today) return;
    save(KEYS.notifySent, today);
    writeSettingsForWorker();
    const st = ctx.getState();
    const title = `Gatiempo · ${st.currentCity.name}`;
    const opts = { body: narrationText || "Miau. Abre la app para ver el día.", icon: "icons/icon-192.png", tag: "aviso-diario" };
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg) await reg.showNotification(title, opts);
      else new Notification(title, opts);
    } catch (_e) {
      /* el navegador no deja */
    }
  }

  function checkNotifyTime() {
    const cfg = notifySettings();
    if (!cfg.enabled || !("Notification" in global) || Notification.permission !== "granted") return;
    const now = new Date();
    const [h, m] = cfg.time.split(":").map(Number);
    const mins = now.getHours() * 60 + now.getMinutes();
    // Solo en los 30 minutos siguientes a la hora elegida, para no avisar al abrir la app por la noche
    if (mins >= h * 60 + m && mins < h * 60 + m + 30) showDailyNotification();
  }

  async function renderNotifyNote() {
    const cfg = notifySettings();
    el.notifyToggle.checked = cfg.enabled;
    el.notifyTime.value = cfg.time;
    if (!("Notification" in global)) {
      el.notifyNote.textContent = "Este navegador no permite avisos. En iPhone, añade la app a la pantalla de inicio primero.";
      return;
    }
    if (Notification.permission === "denied") {
      el.notifyNote.textContent = "Has bloqueado los avisos. Actívalos en los ajustes del navegador.";
      return;
    }
    let background = false;
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      background = Boolean(reg && "periodicSync" in reg);
    } catch (_e) { /* nada */ }
    el.notifyNote.textContent = !cfg.enabled
      ? "Apagado."
      : background
        ? `Cada día a las ${cfg.time}, aunque la app esté cerrada (app instalada en Android).`
        : `Cada día a las ${cfg.time} si la app está abierta. Con la app cerrada (iPhone) hace falta un servidor de avisos.`;
  }

  async function onNotifyChange() {
    const cfg = { enabled: el.notifyToggle.checked, time: el.notifyTime.value || "07:30" };
    if (cfg.enabled && "Notification" in global && Notification.permission === "default") {
      const p = await Notification.requestPermission();
      if (p !== "granted") cfg.enabled = false;
    }
    save(KEYS.notify, cfg);
    await writeSettingsForWorker();
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg && "periodicSync" in reg) {
        if (cfg.enabled) await reg.periodicSync.register("aviso-diario", { minInterval: 60 * 60 * 1000 });
        else await reg.periodicSync.unregister("aviso-diario");
      }
    } catch (_e) { /* sin permiso de segundo plano */ }
    renderNotifyNote();
  }

  /* ---------- 5. Avisos oficiales AEMET ---------- */
  const LEVELS = { amarillo: 1, naranja: 2, rojo: 3 };
  const LEVEL_ICON = { amarillo: "🟡", naranja: "🟠", rojo: "🔴" };

  function readTar(bytes) {
    const files = [];
    let off = 0;
    const dec = new TextDecoder();
    while (off + 512 <= bytes.length) {
      const name = dec.decode(bytes.subarray(off, off + 100)).replace(/\0.*$/s, "");
      if (!name) break;
      const size = parseInt(dec.decode(bytes.subarray(off + 124, off + 136)).replace(/\0.*$/s, "").trim() || "0", 8);
      const type = String.fromCharCode(bytes[off + 156]);
      off += 512;
      if (type === "0" || type === "\0") files.push({ name, data: bytes.subarray(off, off + size) });
      off += Math.ceil(size / 512) * 512;
    }
    return files;
  }

  async function gunzipIfNeeded(bytes) {
    if (bytes[0] !== 0x1f || bytes[1] !== 0x8b || !("DecompressionStream" in global)) return bytes;
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  function pointInPolygon(lat, lon, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [yi, xi] = pts[i];
      const [yj, xj] = pts[j];
      if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }

  function parseCap(xmlText, lat, lon) {
    const doc = new DOMParser().parseFromString(xmlText, "application/xml");
    const out = [];
    const txt = (node, tag) => (node.getElementsByTagName(tag)[0]?.textContent || "").trim();
    Array.from(doc.getElementsByTagName("info")).forEach((info) => {
      if (!txt(info, "language").toLowerCase().startsWith("es")) return;
      let level = "";
      Array.from(info.getElementsByTagName("parameter")).forEach((p) => {
        if (/nivel/i.test(txt(p, "valueName"))) level = txt(p, "value").toLowerCase();
      });
      if (!LEVELS[level]) return;
      const expires = new Date(txt(info, "expires"));
      if (!Number.isNaN(expires.getTime()) && expires < new Date()) return;
      Array.from(info.getElementsByTagName("area")).forEach((area) => {
        const poly = txt(area, "polygon");
        if (!poly) return;
        const pts = poly.split(/\s+/).map((pair) => pair.split(",").map(Number)).filter((p) => p.length === 2 && !p.some(Number.isNaN));
        if (pts.length < 3 || !pointInPolygon(lat, lon, pts)) return;
        out.push({
          level,
          event: txt(info, "event"),
          area: txt(area, "areaDesc"),
          onset: txt(info, "onset"),
          expires: txt(info, "expires"),
        });
      });
    });
    return out;
  }

  async function fetchAemetAlerts(apiKey, lat, lon) {
    const meta = await fetch(`https://opendata.aemet.es/opendata/api/avisos_cap/ultimoelaborado/area/esp?api_key=${encodeURIComponent(apiKey)}`);
    if (!meta.ok) throw new Error(`AEMET ${meta.status}`);
    const info = await meta.json();
    if (Number(info.estado) !== 200 || !info.datos) throw new Error(info.descripcion || "AEMET sin datos");
    const res = await fetch(info.datos);
    if (!res.ok) throw new Error(`AEMET datos ${res.status}`);
    let bytes = await gunzipIfNeeded(new Uint8Array(await res.arrayBuffer()));
    const dec = new TextDecoder("utf-8");
    const head = dec.decode(bytes.subarray(0, 200)).trimStart();
    const xmls = head.startsWith("<") ? [dec.decode(bytes)] : readTar(bytes).filter((f) => /\.xml$/i.test(f.name)).map((f) => dec.decode(f.data));
    const all = xmls.flatMap((x) => parseCap(x, lat, lon));
    // Un aviso por fenómeno, el de nivel más alto
    const byEvent = {};
    all.forEach((a) => {
      const k = a.event.replace(/de nivel \w+|aviso/gi, "").trim();
      if (!byEvent[k] || LEVELS[a.level] > LEVELS[byEvent[k].level]) byEvent[k] = a;
    });
    return Object.values(byEvent).sort((a, b) => LEVELS[b.level] - LEVELS[a.level]);
  }

  async function renderAemet() {
    const st = ctx.getState();
    const box = el.aemetAlerts;
    if (!box) return;
    const apiKey = load(KEYS.aemetKey, "");
    if (!apiKey || st.demoMode) {
      box.classList.add("hidden");
      return;
    }
    const c = st.currentCity;
    const ck = `${c.id}`;
    try {
      let alerts;
      if (aemetCache.key === ck && Date.now() - aemetCache.at < 15 * 60 * 1000) alerts = aemetCache.alerts;
      else {
        alerts = await fetchAemetAlerts(apiKey, c.latitude, c.longitude);
        aemetCache = { key: ck, at: Date.now(), alerts };
      }
      if (ctx.getState().currentCity.id !== c.id) return;
      el.aemetNote.textContent = `Clave guardada. ${alerts.length ? `${alerts.length} aviso(s) activo(s) en ${c.name}.` : `Sin avisos en ${c.name}.`}`;
      if (!alerts.length) {
        box.classList.add("hidden");
        return;
      }
      box.innerHTML = alerts
        .slice(0, 3)
        .map((a) => {
          const until = a.expires ? new Date(a.expires).toLocaleString("es-ES", { weekday: "short", hour: "2-digit", minute: "2-digit" }) : "";
          return `<p class="aemet-alert aemet-${esc(a.level)}">${LEVEL_ICON[a.level]} <strong>${esc(a.event)}</strong> · ${esc(a.area)}${until ? ` · hasta ${esc(until)}` : ""}</p>`;
        })
        .join("");
      box.classList.remove("hidden");
    } catch (e) {
      box.classList.add("hidden");
      el.aemetNote.textContent = `No he podido leer los avisos de AEMET (${e.message}). Revisa la clave.`;
    }
  }

  function renderAemetNote() {
    const k = load(KEYS.aemetKey, "");
    el.aemetKeyInput.value = "";
    el.aemetKeyInput.placeholder = k ? "Clave guardada (pega otra para cambiarla)" : "Pega aquí tu clave de AEMET OpenData";
    el.aemetNote.textContent = k ? "Clave guardada." : "Sin clave no se ven los avisos oficiales. Es gratis y llega por correo.";
  }


  /* ---------- 6. Lluvia en la próxima hora ---------- */
  let rainSeries = null; // { times, mm }
  let rainTimer = null;

  function rainAlertSettings() {
    return load(KEYS.rainAlert, { enabled: false, lastAt: 0 });
  }

  function setRainSeries(times, mm) {
    rainSeries = { times: times || [], mm: (mm || []).map((v) => Number(v) || 0) };
    renderRainHour();
    maybeRainNotify();
  }

  function renderRainHour() {
    if (!el.rainHourBars) return;
    const st = ctx.getState();
    if (!rainSeries || !rainSeries.mm.length) {
      el.rainHourBars.innerHTML = "";
      el.rainHourSummary.textContent = st.demoMode ? "En modo demo no hay datos minuto a minuto" : "Sin datos de los próximos 60 minutos";
      return;
    }
    const n = Math.min(5, rainSeries.mm.length); // ahora + 4 cuartos de hora
    const mm = rainSeries.mm.slice(0, n);
    const t = rainSeries.times.slice(0, n).map(hhmm);
    const wet = (v) => v >= 0.1;
    const first = mm.findIndex(wet);
    let summary;
    if (first < 0) summary = "Sin lluvia en la próxima hora";
    else if (first === 0) {
      const stop = mm.findIndex((v) => !wet(v));
      summary = stop < 0 ? "Llueve ahora y seguirá toda la hora" : `Llueve ahora. Para hacia las ${t[stop]}`;
    } else {
      const total = mm.reduce((a, b) => a + b, 0);
      summary = `Empieza a llover hacia las ${t[first]} (${mm1(total)} mm en la hora)`;
    }
    el.rainHourSummary.textContent = summary;
    const max = Math.max(1, ...mm);
    el.rainHourBars.innerHTML = mm
      .map((v, i) => {
        const h = wet(v) ? Math.max(12, Math.round((v / max) * 100)) : 4;
        return `<div class="rain-q ${wet(v) ? "wet" : ""}">
          <span class="rain-q-mm">${wet(v) ? mm1(v) : ""}</span>
          <span class="rain-q-bar"><span style="height:${h}%"></span></span>
          <span class="rain-q-time">${i === 0 ? "Ahora" : esc(t[i])}</span>
        </div>`;
      })
      .join("");
  }

  async function maybeRainNotify() {
    const cfg = rainAlertSettings();
    if (!cfg.enabled || !rainSeries || !("Notification" in global) || Notification.permission !== "granted") return;
    const mm = rainSeries.mm.slice(0, 5);
    if (mm[0] >= 0.1) return; // ya llueve: no avisamos
    const i = mm.findIndex((v) => v >= 0.1);
    if (i < 1) return;
    if (Date.now() - (cfg.lastAt || 0) < 2 * 60 * 60 * 1000) return; // como mucho, un aviso cada 2 h
    save(KEYS.rainAlert, { ...cfg, lastAt: Date.now() });
    const st = ctx.getState();
    const opts = { body: `Miau. Lluvia en unos ${i * 15} min. ${jokeFor("rainSoon", new Date().toISOString().slice(0, 10))}`, icon: "icons/icon-192.png", tag: "aviso-lluvia" };
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg) await reg.showNotification(`Gatiempo · ${st.currentCity.name}`, opts);
      else new Notification(`Gatiempo · ${st.currentCity.name}`, opts);
    } catch (_e) { /* el navegador no deja */ }
  }

  async function onRainAlertChange() {
    const cfg = { ...rainAlertSettings(), enabled: el.rainAlertToggle.checked };
    if (cfg.enabled && "Notification" in global && Notification.permission === "default") {
      if ((await Notification.requestPermission()) !== "granted") cfg.enabled = false;
    }
    save(KEYS.rainAlert, cfg);
    await writeSettingsForWorker();
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg && "periodicSync" in reg && cfg.enabled) await reg.periodicSync.register("aviso-diario", { minInterval: 60 * 60 * 1000 });
    } catch (_e) { /* nada */ }
    renderRainAlertNote();
    maybeRainNotify();
  }

  function renderRainAlertNote() {
    if (!el.rainAlertToggle) return;
    const cfg = rainAlertSettings();
    el.rainAlertToggle.checked = cfg.enabled;
    el.rainAlertNote.textContent = cfg.enabled
      ? "Te aviso si va a empezar a llover en los próximos 60 minutos. Con la app abierta lo miro cada 10 minutos."
      : "Apagado.";
  }

  /* ---------- 7. Radar de lluvia (RainViewer) ---------- */
  const RADAR_Z = 7; // zoom máximo que permite RainViewer
  const radar = { frames: [], host: "", idx: 0, playing: true, timer: null, loadedAt: 0, layers: [], center: null, visible: false };

  function lonLatToPx(lat, lon, z) {
    const size = 256 * 2 ** z;
    const sin = Math.sin((lat * Math.PI) / 180);
    return {
      x: ((lon + 180) / 360) * size,
      y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size,
    };
  }

  function tileGrid(lat, lon) {
    const W = el.radarBox.clientWidth || 360;
    const H = el.radarBox.clientHeight || 280;
    const c = lonLatToPx(lat, lon, RADAR_Z);
    const left = c.x - W / 2;
    const top = c.y - H / 2;
    const n = 2 ** RADAR_Z;
    const tiles = [];
    for (let ty = Math.floor(top / 256); ty <= Math.floor((top + H) / 256); ty++) {
      if (ty < 0 || ty >= n) continue;
      for (let tx = Math.floor(left / 256); tx <= Math.floor((left + W) / 256); tx++) {
        tiles.push({ x: ((tx % n) + n) % n, y: ty, left: Math.round(tx * 256 - left), top: Math.round(ty * 256 - top) });
      }
    }
    return tiles;
  }

  function layerHtml(tiles, urlFor, cls) {
    return `<div class="radar-layer ${cls}">${tiles
      .map((t) => `<img alt="" loading="lazy" decoding="async" src="${urlFor(t)}" style="left:${t.left}px;top:${t.top}px" />`)
      .join("")}</div>`;
  }

  function showRadarFrame(i) {
    if (!radar.frames.length) return;
    radar.idx = (i + radar.frames.length) % radar.frames.length;
    radar.layers.forEach((l, k) => l.classList.toggle("on", k === radar.idx));
    el.radarSlider.value = String(radar.idx);
    const f = radar.frames[radar.idx];
    const d = new Date(f.time * 1000);
    const ago = Math.round((Date.now() - d.getTime()) / 60000);
    el.radarTime.textContent = `${d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}${radar.idx === radar.frames.length - 1 ? ` · hace ${ago} min` : ""}`;
  }

  function radarLoop() {
    clearTimeout(radar.timer);
    if (!radar.playing || !radar.frames.length || document.hidden) return;
    const last = radar.idx === radar.frames.length - 1;
    radar.timer = setTimeout(() => {
      showRadarFrame(radar.idx + 1);
      radarLoop();
    }, last ? 1800 : 550);
  }

  async function renderRadar(force) {
    const st = ctx.getState();
    if (!el.radarBox || !st.currentCity) return;
    const c = st.currentCity;
    const centerKey = `${c.latitude},${c.longitude},${el.radarBox.clientWidth}`;
    const stale = Date.now() - radar.loadedAt > 10 * 60 * 1000;
    if (!force && !stale && radar.center === centerKey) return;
    if (!radar.visible && !force) return;
    radar.center = centerKey;
    const tiles = tileGrid(c.latitude, c.longitude);
    const base = layerHtml(tiles, (t) => `https://${"abcd"[(t.x + t.y) % 4]}.basemaps.cartocdn.com/dark_all/${RADAR_Z}/${t.x}/${t.y}.png`, "radar-base");
    el.radarMsg.classList.add("hidden");
    try {
      const res = await fetch("https://api.rainviewer.com/public/weather-maps.json");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      radar.host = data.host;
      radar.frames = (data.radar && data.radar.past) || [];
      radar.loadedAt = Date.now();
      const layers = radar.frames.map((f) =>
        layerHtml(tiles, (t) => `${radar.host}${f.path}/256/${RADAR_Z}/${t.x}/${t.y}/2/1_1.png`, "radar-rain")
      );
      el.radarTiles.innerHTML = base + layers.join("");
      radar.layers = Array.from(el.radarTiles.querySelectorAll(".radar-rain"));
      el.radarSlider.max = String(Math.max(0, radar.frames.length - 1));
      showRadarFrame(radar.frames.length - 1);
      radarLoop();
    } catch (_e) {
      el.radarTiles.innerHTML = base;
      radar.frames = [];
      radar.layers = [];
      el.radarMsg.textContent = "No he podido cargar el radar. Prueba en un rato.";
      el.radarMsg.classList.remove("hidden");
      el.radarTime.textContent = "--:--";
    }
  }

  function setupRadar() {
    if (!el.radarBox) return;
    el.radarPlayBtn.addEventListener("click", () => {
      radar.playing = !radar.playing;
      el.radarPlayBtn.textContent = radar.playing ? "⏸" : "▶";
      el.radarPlayBtn.setAttribute("aria-pressed", String(radar.playing));
      radarLoop();
    });
    el.radarSlider.addEventListener("input", () => {
      radar.playing = false;
      el.radarPlayBtn.textContent = "▶";
      el.radarPlayBtn.setAttribute("aria-pressed", "false");
      clearTimeout(radar.timer);
      showRadarFrame(Number(el.radarSlider.value));
    });
    // Solo descarga el radar cuando la sección se ve en pantalla
    if ("IntersectionObserver" in global) {
      new IntersectionObserver((entries) => {
        radar.visible = entries.some((e) => e.isIntersecting);
        if (radar.visible) {
          renderRadar(false);
          radarLoop();
        } else clearTimeout(radar.timer);
      }, { rootMargin: "200px" }).observe(el.radarBox);
    } else {
      radar.visible = true;
    }
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && radar.visible) {
        renderRadar(false);
        radarLoop();
      }
    });
  }

  /* ---------- Arranque ---------- */
  function init(context) {
    ctx = context;
    [
      ["catNarration", "catNarration"], ["aemetAlerts", "aemetAlerts"],
      ["escapeList", "escapeList"], ["escapeSubtitle", "escapeSubtitle"], ["refreshEscapeBtn", "refreshEscapeBtn"],
      ["diaryTable", "diaryTable"], ["diarySubtitle", "diarySubtitle"], ["diaryYearAgo", "diaryYearAgo"], ["diaryExportBtn", "diaryExportBtn"],
      ["notifyToggle", "dailyNotifyToggle"], ["notifyTime", "dailyNotifyTime"], ["notifyNote", "dailyNotifyNote"],
      ["rainHourBars", "rainHourBars"], ["rainHourSummary", "rainHourSummary"],
      ["radarBox", "radarBox"], ["radarTiles", "radarTiles"], ["radarMsg", "radarMsg"],
      ["radarPlayBtn", "radarPlayBtn"], ["radarSlider", "radarSlider"], ["radarTime", "radarTime"],
      ["rainAlertToggle", "rainAlertToggle"], ["rainAlertNote", "rainAlertNote"],
      ["aemetKeyInput", "aemetKeyInput"], ["aemetKeySaveBtn", "aemetKeySaveBtn"], ["aemetNote", "aemetKeyNote"],
    ].forEach(([k, id]) => (el[k] = document.getElementById(id)));

    el.refreshEscapeBtn?.addEventListener("click", () => renderEscape(true));
    el.diaryExportBtn?.addEventListener("click", exportDiary);
    el.notifyToggle?.addEventListener("change", onNotifyChange);
    el.notifyTime?.addEventListener("change", onNotifyChange);
    el.aemetKeySaveBtn?.addEventListener("click", () => {
      const v = el.aemetKeyInput.value.trim();
      if (!v) return;
      save(KEYS.aemetKey, v);
      aemetCache = { key: "", at: 0, alerts: [] };
      renderAemetNote();
      renderAemet();
    });

    el.rainAlertToggle?.addEventListener("change", onRainAlertChange);
    setupRadar();
    renderNotifyNote();
    renderRainAlertNote();
    renderAemetNote();
    setInterval(checkNotifyTime, 30 * 1000);
    // Lluvia minuto a minuto: cada 10 min con la app abierta
    clearInterval(rainTimer);
    rainTimer = setInterval(() => {
      if (!document.hidden && ctx.refreshRain) ctx.refreshRain();
    }, 10 * 60 * 1000);
  }

  function update() {
    const st = ctx.getState();
    if (!st.weather) return;
    renderNarration(st.weather, null);
    recordDiary(st);
    renderDiary();
    renderEscape(false);
    renderAemet();
    renderRadar(false);
    if (st.demoMode) { rainSeries = null; renderRainHour(); }
    checkNotifyTime();
  }

  WeatherApp.extras = {
    init,
    update,
    setRainSeries,
    setRainSoon(min) {
      const st = ctx && ctx.getState();
      if (st && st.weather) renderNarration(st.weather, min);
    },
    refreshUnits() {
      lastEscapeKey = "";
      update();
    },
  };
})(window);
