(function (global) {
  const WeatherApp = (global.WeatherApp = global.WeatherApp || {});
  const { codes, service, audio } = WeatherApp;
  const cat = WeatherApp.cat ? WeatherApp.cat.create(document.getElementById("weatherCat")) : null;
  const extras = WeatherApp.extras || null;
  WeatherApp.currentCityName = () => (state.currentCity ? state.currentCity.name : "");

  const STORAGE_KEYS = {
    unit: "weather_app_unit",
    favorites: "weather_app_favorites",
    lastCity: "weather_app_last_city",
    demoMode: "weather_app_demo_mode",
    hourlyMetric: "weather_app_hourly_metric",
    history: "weather_app_history",
  };

  const DEFAULT_FAVORITES = [
    {
      id: "40.417_-3.704",
      name: "Madrid",
      admin1: "Comunidad de Madrid",
      country: "España",
      latitude: 40.4168,
      longitude: -3.7038,
      timezone: "Europe/Madrid",
    },
    {
      id: "28.464_-16.252",
      name: "Santa Cruz de Tenerife",
      admin1: "Canarias",
      country: "España",
      latitude: 28.4636,
      longitude: -16.2518,
      timezone: "Atlantic/Canary",
    },
  ];

  const HOURLY_METRIC_META = {
    temp: {
      subtitle: "Temperatura (°C)",
      color: "#FBBF24",
      areaTop: "#FBBF24",
      areaBottom: "#38BDF8",
    },
    feels: {
      subtitle: "Sensación (°C)",
      color: "#F472B6",
      areaTop: "#F472B6",
      areaBottom: "#38BDF8",
    },
    rain: {
      subtitle: "Lluvia (%)",
      color: "#38BDF8",
      areaTop: "#38BDF8",
      areaBottom: "#1D4ED8",
    },
    wind: {
      subtitle: "Viento (km/h)",
      color: "#34D399",
      areaTop: "#34D399",
      areaBottom: "#0284C7",
    },
    clouds: {
      subtitle: "Nubes (%)",
      color: "#CBD5E1",
      areaTop: "#CBD5E1",
      areaBottom: "#475569",
    },
    uv: {
      subtitle: "Índice UV",
      color: "#F97316",
      areaTop: "#F97316",
      areaBottom: "#A855F7",
    },
  };

  const state = {
    unit: loadStorage(STORAGE_KEYS.unit, "C"),
    favorites: loadStorage(STORAGE_KEYS.favorites, DEFAULT_FAVORITES),
    currentCity: loadStorage(STORAGE_KEYS.lastCity, DEFAULT_FAVORITES[0]),
    // 22/12: sin botón Demo en la app publicada. Siempre datos reales.
    demoMode: false,
    history: loadStorage("weather_app_history", []),
    hourlyMetric: loadStorage(STORAGE_KEYS.hourlyMetric, "temp"),
    weather: null,
    airQuality: null,
    expandedDayIndex: 0,
    showFeels: false,
    searchResults: [],
    activeSearchIndex: -1,
    isLoading: false,
  };

  // 22/12: Javi cambia las ciudades fijas. Fuera Barcelona y Ciudad de México
  // (las que venían por defecto) y entra Santa Cruz de Tenerife. Solo una vez.
  (function migrateFavorites() {
    const FLAG = "weather_app_fav_migr_tenerife";
    if (localStorage.getItem(FLAG)) return;
    const drop = ["41.387_2.169", "19.433_-99.133"];
    let favs = Array.isArray(state.favorites) ? state.favorites : [];
    favs = favs.filter((c) => c && !drop.includes(c.id) && c.name !== "Barcelona" && c.name !== "Ciudad de México");
    if (!favs.some((c) => c.name === "Santa Cruz de Tenerife")) favs.push(DEFAULT_FAVORITES[1]);
    state.favorites = favs;
    saveStorage(STORAGE_KEYS.favorites, favs);
    localStorage.setItem(FLAG, "1");
  })();

  const el = {};
  let lastLive = null;

  function loadStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function saveStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      // Ignorar errores de almacenamiento privado
    }
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function cacheElements() {
    el.citiesSheet = document.getElementById("citiesSheet");
    el.citiesCloseBtn = document.getElementById("citiesCloseBtn");
    el.citiesEditBtn = document.getElementById("citiesEditBtn");
    el.citiesHistoryHead = document.getElementById("citiesHistoryHead");
    el.citiesSaved = document.getElementById("citiesSaved");
    el.citiesHistory = document.getElementById("citiesHistory");
    el.citiesHistoryClear = document.getElementById("citiesHistoryClear");
    el.citiesSearchInput = document.getElementById("citiesSearchInput");
    el.citiesSearchResults = document.getElementById("citiesSearchResults");
    el.body = document.body;
    el.lastUpdatedLabel = document.getElementById("lastUpdatedLabel");
    el.searchInput = document.getElementById("citySearchInput");
    el.clearSearchBtn = document.getElementById("clearSearchBtn");
    el.searchResultsList = document.getElementById("searchResultsList");
    el.geoLocationBtn = document.getElementById("geoLocationBtn");
    el.unitToggleBtn = document.getElementById("unitToggleBtn");
    el.demoModeBtn = document.getElementById("demoModeBtn");
    el.ambientAudioBtn = document.getElementById("ambientAudioBtn");
    el.ambientAudioLabel = document.getElementById("ambientAudioLabel");
    el.favoritesList = document.getElementById("favoritesList");
    el.statusBanner = document.getElementById("statusBanner");

    el.currentCityName = document.getElementById("currentCityName");
    el.favoriteToggleBtn = document.getElementById("favoriteToggleBtn");
    el.currentLocationMeta = document.getElementById("currentLocationMeta");
    el.currentDateTime = document.getElementById("currentDateTime");
    el.refreshBtn = document.getElementById("refreshBtn");
    el.currentWeatherIcon = document.getElementById("currentWeatherIcon");
    el.currentTemp = document.getElementById("currentTemp");
    el.currentTempUnit = document.getElementById("currentTempUnit");
    el.currentConditionText = document.getElementById("currentConditionText");
    el.heroMaxTemp = document.getElementById("heroMaxTemp");
    el.heroMinTemp = document.getElementById("heroMinTemp");
    el.yesterdayCompareLine = document.getElementById("yesterdayCompareLine");

    el.hourlyLayerSelector = document.getElementById("hourlyLayerSelector");
    el.hourlyMetricSubtitle = document.getElementById("hourlyMetricSubtitle");
    el.hourlyStrip = document.getElementById("hourlyStrip");
    el.dailyList = document.getElementById("dailyList");
    el.dailyDetail = document.getElementById("dailyDetail");
    el.heroStats = document.getElementById("heroStats");
    el.windAlert = document.getElementById("windAlert");
    el.todayTomorrow = document.getElementById("todayTomorrow");
    el.lifeGrid = document.getElementById("lifeGrid");
    el.refreshDuelBtn = document.getElementById("refreshDuelBtn");
    el.duelWinnerSubtitle = document.getElementById("duelWinnerSubtitle");
    el.duelList = document.getElementById("duelList");

    el.aqiBadge = document.getElementById("aqiBadge");
    el.aqiValue = document.getElementById("aqiValue");
    el.aqiMarker = document.getElementById("aqiMarker");
    el.aqiAdvice = document.getElementById("aqiAdvice");
    el.aqiParticles = document.getElementById("aqiParticles");

    el.humidityTag = document.getElementById("humidityTag");
    el.humidityValue = document.getElementById("humidityValue");
    el.humidityBar = document.getElementById("humidityBar");
    el.dewPointLabel = document.getElementById("dewPointLabel");
    el.windDirLabel = document.getElementById("windDirLabel");
    el.windSpeedValue = document.getElementById("windSpeedValue");
    el.windArrow = document.getElementById("windArrow");
    el.windGustsLabel = document.getElementById("windGustsLabel");
    el.uvLevelBadge = document.getElementById("uvLevelBadge");
    el.uvValue = document.getElementById("uvValue");
    el.uvBar = document.getElementById("uvBar");
    el.uvAdviceLabel = document.getElementById("uvAdviceLabel");
    el.pressureTag = document.getElementById("pressureTag");
    el.pressureValue = document.getElementById("pressureValue");
    el.cloudCoverLabel = document.getElementById("cloudCoverLabel");
    el.daylightDuration = document.getElementById("daylightDuration");
    el.sunriseTime = document.getElementById("sunriseTime");
    el.sunsetTime = document.getElementById("sunsetTime");
    el.sunPositionDot = document.getElementById("sunPositionDot");
    el.moonPhaseLabel = document.getElementById("moonPhaseLabel");
    el.visibilityValue = document.getElementById("visibilityValue");
    el.weatherCanvas = document.getElementById("weatherCanvas");
  }

  /* Animación atmosférica en Canvas */
  const sceneAnim = {
    theme: "",
    particles: [],
    rafId: null,
    flashAlpha: 0,
    nextFlashAt: 0,
    width: 0,
    height: 0,
  };

  function resizeWeatherCanvas() {
    if (!el.weatherCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    sceneAnim.width = window.innerWidth;
    sceneAnim.height = window.innerHeight;
    el.weatherCanvas.width = Math.floor(sceneAnim.width * dpr);
    el.weatherCanvas.height = Math.floor(sceneAnim.height * dpr);
    const ctx = el.weatherCanvas.getContext("2d");
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function buildParticlesForTheme(theme) {
    const w = sceneAnim.width || window.innerWidth;
    const h = sceneAnim.height || window.innerHeight;
    const list = [];

    if (theme === "theme-rain" || theme === "theme-storm") {
      const count = theme === "theme-storm" ? 130 : 95;
      for (let i = 0; i < count; i++) {
        list.push({
          x: Math.random() * w,
          y: Math.random() * h,
          len: 16 + Math.random() * 18,
          speed: 9 + Math.random() * 7,
          vx: -1.8 - Math.random() * 1.1,
          alpha: 0.34 + Math.random() * 0.38,
        });
      }
    } else if (theme === "theme-snow") {
      for (let i = 0; i < 85; i++) {
        list.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 1.8 + Math.random() * 3.2,
          speed: 0.7 + Math.random() * 1.4,
          drift: Math.random() * Math.PI * 2,
          alpha: 0.45 + Math.random() * 0.45,
        });
      }
    } else if (theme === "theme-clear-night") {
      for (let i = 0; i < 75; i++) {
        list.push({
          x: Math.random() * w,
          y: Math.random() * (h * 0.75),
          r: 1 + Math.random() * 1.9,
          phase: Math.random() * Math.PI * 2,
          speed: 0.02 + Math.random() * 0.03,
          sparkle: i % 6 === 0,
        });
      }
    } else if (theme === "theme-clear-day") {
      for (let i = 0; i < 34; i++) {
        list.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 1.8 + Math.random() * 3,
          speed: 0.25 + Math.random() * 0.4,
          alpha: 0.2 + Math.random() * 0.28,
        });
      }
    } else {
      for (let i = 0; i < 18; i++) {
        list.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 50 + Math.random() * 80,
          speed: 0.25 + Math.random() * 0.4,
          alpha: 0.05 + Math.random() * 0.05,
        });
      }
    }
    return list;
  }

  function stepWeatherCanvas(now) {
    if (!el.weatherCanvas) return;
    const ctx = el.weatherCanvas.getContext("2d");
    if (!ctx) return;

    const w = sceneAnim.width;
    const h = sceneAnim.height;
    ctx.clearRect(0, 0, w, h);

    if (sceneAnim.theme === "theme-rain" || sceneAnim.theme === "theme-storm") {
      ctx.lineWidth = 1.2;
      ctx.lineCap = "round";
      for (const p of sceneAnim.particles) {
        ctx.strokeStyle = `rgba(186, 230, 253, ${p.alpha})`;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.vx * 1.4, p.y + p.len);
        ctx.stroke();
        p.x += p.vx;
        p.y += p.speed;
        if (p.y > h) {
          p.y = -p.len;
          p.x = Math.random() * (w + 60);
        }
        if (p.x < -20) p.x = w + 10;
      }

      if (sceneAnim.theme === "theme-storm") {
        if (now > sceneAnim.nextFlashAt) {
          sceneAnim.flashAlpha = 0.28;
          sceneAnim.nextFlashAt = now + 4500 + Math.random() * 6000;
        }
        if (sceneAnim.flashAlpha > 0.01) {
          ctx.fillStyle = `rgba(224, 231, 255, ${sceneAnim.flashAlpha})`;
          ctx.fillRect(0, 0, w, h);
          sceneAnim.flashAlpha *= 0.88;
        }
      }
    } else if (sceneAnim.theme === "theme-snow") {
      for (const p of sceneAnim.particles) {
        p.drift += 0.02;
        p.x += Math.sin(p.drift) * 0.5;
        p.y += p.speed;
        if (p.y > h) {
          p.y = -6;
          p.x = Math.random() * w;
        }
        ctx.fillStyle = `rgba(241, 245, 249, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (sceneAnim.theme === "theme-clear-night") {
      for (const p of sceneAnim.particles) {
        p.phase += p.speed;
        const alpha = 0.25 + 0.7 * (0.5 + 0.5 * Math.sin(p.phase));
        ctx.fillStyle = `rgba(248, 250, 252, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        if (p.sparkle && alpha > 0.7) {
          ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.65).toFixed(2)})`;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(p.x - p.r * 3, p.y);
          ctx.lineTo(p.x + p.r * 3, p.y);
          ctx.moveTo(p.x, p.y - p.r * 3);
          ctx.lineTo(p.x, p.y + p.r * 3);
          ctx.stroke();
        }
      }
    } else if (sceneAnim.theme === "theme-clear-day") {
      for (const p of sceneAnim.particles) {
        p.y -= p.speed;
        if (p.y < -10) {
          p.y = h + 10;
          p.x = Math.random() * w;
        }
        ctx.fillStyle = `rgba(254, 243, 199, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      for (const p of sceneAnim.particles) {
        p.x += p.speed;
        if (p.x - p.r > w) p.x = -p.r;
        ctx.fillStyle = `rgba(226, 232, 240, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    sceneAnim.rafId = requestAnimationFrame(stepWeatherCanvas);
  }

  function setWeatherScene(theme) {
    if (!el.weatherCanvas) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    if (sceneAnim.theme === theme && sceneAnim.rafId) return;

    sceneAnim.theme = theme;
    resizeWeatherCanvas();
    sceneAnim.particles = buildParticlesForTheme(theme);
    sceneAnim.nextFlashAt = performance.now() + 2500;

    if (!sceneAnim.rafId) {
      sceneAnim.rafId = requestAnimationFrame(stepWeatherCanvas);
    }
  }

  let toastTimer = null;
  function showToast(message) {
    clearTimeout(toastTimer);
    if (!message) {
      el.statusBanner.classList.add("hidden");
      el.statusBanner.textContent = "";
      return;
    }
    el.statusBanner.className = "status-banner";
    el.statusBanner.textContent = message;
    toastTimer = setTimeout(() => {
      el.statusBanner.classList.add("hidden");
    }, 4500);
  }

  function formatCityMeta(city) {
    const parts = [city.admin1, city.country].filter(Boolean);
    return parts.length > 0
      ? parts.join(", ")
      : `${Number(city.latitude).toFixed(2)}°, ${Number(city.longitude).toFixed(2)}°`;
  }

  function formatLocalDateTime(isoString) {
    if (!isoString) return "";
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return isoString;
    return date.toLocaleString("es-ES", {
      weekday: "long",
      day: "numeric",
      month: "long",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function extractTimeHHMM(isoString) {
    if (!isoString || !isoString.includes("T")) return "--:--";
    return isoString.split("T")[1].slice(0, 5);
  }

  function computeDaylightDuration(sunriseIso, sunsetIso) {
    const s1 = new Date(sunriseIso);
    const s2 = new Date(sunsetIso);
    if (Number.isNaN(s1.getTime()) || Number.isNaN(s2.getTime())) return "--";
    const diffMins = Math.max(0, Math.round((s2 - s1) / 60000));
    const h = Math.floor(diffMins / 60);
    const m = diffMins % 60;
    return `${h}h ${String(m).padStart(2, "0")}m`;
  }

  function updateSunArcDot(currentIso, sunriseIso, sunsetIso) {
    const now = new Date(currentIso);
    const rise = new Date(sunriseIso);
    const set = new Date(sunsetIso);
    let t = 0.5;
    if (!Number.isNaN(now.getTime()) && !Number.isNaN(rise.getTime()) && !Number.isNaN(set.getTime())) {
      const span = set - rise;
      if (span > 0) {
        t = Math.min(1, Math.max(0, (now - rise) / span));
      }
    }
    const angle = Math.PI * (1 - t);
    const cx = 50 + 42 * Math.cos(angle);
    const cy = 34 - 26 * Math.sin(angle);
    el.sunPositionDot.setAttribute("cx", cx.toFixed(1));
    el.sunPositionDot.setAttribute("cy", cy.toFixed(1));
    const mini = document.getElementById("heroSunDot");
    if (mini) {
      mini.setAttribute("cx", cx.toFixed(1));
      mini.setAttribute("cy", cy.toFixed(1));
    }
  }

  function isCityFavorite(city) {
    return state.favorites.some((f) => f.id === city.id);
  }

  function syncTopbarControls() {
    const pills = el.unitToggleBtn.querySelectorAll(".unit-pill");
    pills.forEach((pill) => {
      pill.classList.toggle("active", pill.dataset.unit === state.unit);
    });
    el.demoModeBtn.classList.toggle("active-mode", state.demoMode);
    el.demoModeBtn.setAttribute("aria-pressed", String(state.demoMode));

    el.hourlyLayerSelector.querySelectorAll(".seg-btn").forEach((btn) => {
      const isSelected = btn.dataset.hourlyMetric === state.hourlyMetric;
      btn.classList.toggle("active", isSelected);
      btn.setAttribute("aria-selected", String(isSelected));
    });

    if (audio && el.ambientAudioBtn) {
      const aState = audio.getState();
      el.ambientAudioBtn.classList.toggle("active-mode", aState.isPlaying);
      el.ambientAudioBtn.setAttribute("aria-pressed", String(aState.isPlaying));
      if (el.ambientAudioLabel) {
        el.ambientAudioLabel.textContent = aState.isPlaying ? aState.label : "Ambiente";
      }
    }
  }

  function renderFavorites() {
    renderCitiesTab();
    if (!state.favorites.length) {
      el.favoritesList.innerHTML =
        '<span class="brand-subtitle">Pulsa ★ junto al nombre de la ciudad para guardarla aquí.</span>';
      return;
    }

    el.favoritesList.innerHTML = state.favorites
      .map((fav) => {
        const isActive = fav.id === state.currentCity.id;
        const tempText =
          typeof fav.lastTempC === "number"
            ? service.formatTemp(fav.lastTempC, state.unit)
            : "";
        return `
          <div class="fav-chip ${isActive ? "active" : ""}" data-fav-id="${escapeHtml(fav.id)}" role="button" tabindex="0">
            <span>${escapeHtml(fav.name)}</span>
            ${tempText ? `<span class="fav-chip-temp">${escapeHtml(tempText)}</span>` : ""}
            <span class="fav-chip-remove" data-remove-id="${escapeHtml(fav.id)}" title="Quitar de favoritos" aria-label="Quitar ${escapeHtml(fav.name)}">&times;</span>
          </div>
        `;
      })
      .join("");
  }

  /* ---------- Pantalla «Ciudades»: guardadas y consultadas ---------- */
  const cityLive = {}; // id -> { temp, code, isDay, max, min, offset }
  let citiesEditing = false;

  function cityLocalTime(offsetSec) {
    if (typeof offsetSec !== "number") return "";
    const d = new Date(Date.now() + offsetSec * 1000);
    return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
  }

  function cityCard(city, kind) {
    const live = cityLive[city.id];
    const isActive = state.currentCity && city.id === state.currentCity.id;
    const saved = isCityFavorite(city);
    const meta = live ? codes.getWeatherMeta(live.code, live.isDay) : null;
    const temp = live ? live.temp : city.lastTempC;
    const tTxt = typeof temp === "number" ? service.formatTemp(temp, state.unit) : "--";
    const sub = isActive ? "Ahora mismo" : live ? cityLocalTime(live.offset) : city.admin1 || city.country || "";
    const mm =
      live && typeof live.max === "number"
        ? `Máx. ${service.formatTemp(live.max, state.unit)}  Mín. ${service.formatTemp(live.min, state.unit)}`
        : "";
    const theme = meta ? meta.theme.replace("theme-", "") : "clear-night";
    return `
      <li class="city-card sky-${theme} ${isActive ? "active" : ""}">
        <button type="button" class="city-card-open" data-city-open="${escapeHtml(city.id)}">
          <span class="cc-top">
            <span class="cc-name">${escapeHtml(city.name)}</span>
            <span class="cc-temp">${escapeHtml(tTxt)}</span>
          </span>
          <span class="cc-sub">${escapeHtml(sub)}</span>
          <span class="cc-bottom">
            <span class="cc-cond">${meta ? escapeHtml(meta.label) : ""}</span>
            <span class="cc-mm">${escapeHtml(mm)}</span>
          </span>
        </button>
        ${
          kind === "history" && !saved
            ? `<button type="button" class="cc-save" data-city-save="${escapeHtml(city.id)}">☆ Guardar</button>`
            : ""
        }
        <button type="button" class="cc-del" data-city-del="${escapeHtml(city.id)}" data-kind="${kind}" aria-label="Quitar ${escapeHtml(city.name)}">&minus;</button>
      </li>`;
  }

  function historyOnly() {
    return state.history.filter((c) => !isCityFavorite(c));
  }

  function renderCitiesTab() {
    if (!el.citiesSaved) return;
    el.citiesSheet.classList.toggle("editing", citiesEditing);
    el.citiesEditBtn.textContent = citiesEditing ? "OK" : "Editar";
    el.citiesSaved.innerHTML = state.favorites.length
      ? state.favorites.map((c) => cityCard(c, "saved")).join("")
      : '<li class="cities-empty">Busca una ciudad abajo para guardarla.</li>';
    const hist = historyOnly();
    el.citiesHistory.innerHTML = hist.map((c) => cityCard(c, "history")).join("");
    el.citiesHistoryHead.classList.toggle("hidden", !hist.length);
  }

  let citiesLiveAt = 0;
  async function refreshCitiesLive() {
    const list = [...state.favorites, ...historyOnly()].slice(0, 30);
    if (!list.length || state.demoMode) return;
    if (Date.now() - citiesLiveAt < 5 * 60 * 1000 && list.every((c) => cityLive[c.id])) return;
    const q = new URLSearchParams({
      latitude: list.map((c) => Number(c.latitude).toFixed(4)).join(","),
      longitude: list.map((c) => Number(c.longitude).toFixed(4)).join(","),
      current: "temperature_2m,weather_code,is_day",
      daily: "temperature_2m_max,temperature_2m_min",
      timezone: "auto",
      forecast_days: "1",
    });
    try {
      const res = await fetch(`https://api.open-meteo.com/v1/forecast?${q}`);
      if (!res.ok) return;
      let data = await res.json();
      if (!Array.isArray(data)) data = [data];
      data.forEach((d, i) => {
        const c = list[i];
        if (!c || !d || !d.current) return;
        cityLive[c.id] = {
          temp: d.current.temperature_2m,
          code: d.current.weather_code,
          isDay: Boolean(d.current.is_day),
          max: d.daily ? d.daily.temperature_2m_max[0] : null,
          min: d.daily ? d.daily.temperature_2m_min[0] : null,
          offset: d.utc_offset_seconds,
        };
      });
      citiesLiveAt = Date.now();
      renderCitiesTab();
    } catch (_e) {
      // Sin red: se quedan las últimas temperaturas guardadas
    }
  }

  function openCitiesSheet() {
    citiesEditing = false;
    renderCitiesTab();
    el.citiesSheet.hidden = false;
    document.documentElement.classList.add("cities-open");
    requestAnimationFrame(() => el.citiesSheet.classList.add("open"));
    refreshCitiesLive();
  }

  function closeCitiesSheet() {
    el.citiesSheet.classList.remove("open");
    document.documentElement.classList.remove("cities-open");
    el.citiesSearchInput.value = "";
    el.citiesSearchResults.classList.add("hidden");
    setTimeout(() => {
      if (!el.citiesSheet.classList.contains("open")) el.citiesSheet.hidden = true;
    }, 260);
  }

  function rememberCity(city, tempC) {
    const entry = { ...city, lastTempC: typeof tempC === "number" ? tempC : city.lastTempC, seenAt: Date.now() };
    state.history = [entry, ...state.history.filter((c) => c.id !== city.id)].slice(0, 20);
    saveStorage(STORAGE_KEYS.history, state.history);
    let favChanged = false;
    state.favorites = state.favorites.map((f) => {
      if (f.id !== city.id || typeof tempC !== "number") return f;
      favChanged = true;
      return { ...f, lastTempC: tempC };
    });
    if (favChanged) saveStorage(STORAGE_KEYS.favorites, state.favorites);
    renderCitiesTab();
  }

  function saveCityToFavorites(city) {
    if (isCityFavorite(city)) return;
    state.favorites = [...state.favorites, city].slice(0, 12);
    saveStorage(STORAGE_KEYS.favorites, state.favorites);
    updateFavoriteStar();
    renderFavorites();
    renderFavoritesDuel();
  }

  function removeCityFavorite(id) {
    state.favorites = state.favorites.filter((f) => f.id !== id);
    saveStorage(STORAGE_KEYS.favorites, state.favorites);
    updateFavoriteStar();
    renderFavorites();
    renderFavoritesDuel();
  }

  let citiesSearchTimer = null;
  let citiesSearchResults = [];
  function bindCitiesTab() {
    if (!el.citiesSaved) return;
    document.querySelectorAll('.tabbar [data-sheet="ciudades"]').forEach((t) =>
      t.addEventListener("click", (e) => {
        e.preventDefault();
        openCitiesSheet();
      })
    );
    el.citiesCloseBtn.addEventListener("click", closeCitiesSheet);
    el.citiesEditBtn.addEventListener("click", () => {
      citiesEditing = !citiesEditing;
      renderCitiesTab();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !el.citiesSheet.hidden) closeCitiesSheet();
    });
    el.citiesSearchInput.addEventListener("input", () => {
      const val = el.citiesSearchInput.value.trim();
      clearTimeout(citiesSearchTimer);
      if (val.length < 2) {
        el.citiesSearchResults.classList.add("hidden");
        return;
      }
      citiesSearchTimer = setTimeout(async () => {
        const results = await service.searchCities(val, state.demoMode);
        if (el.citiesSearchInput.value.trim() !== val) return;
        citiesSearchResults = results;
        el.citiesSearchResults.innerHTML = results.length
          ? results
              .map(
                (c, i) => `<li><button type="button" class="city-result" data-result-idx="${i}">
                  <span class="cr-name">${escapeHtml(c.name)}</span>
                  <span class="cr-meta">${escapeHtml(formatCityMeta(c))}</span>
                  <span class="cr-add">+ Guardar</span></button></li>`
              )
              .join("")
          : '<li class="cities-empty">No encuentro esa ciudad.</li>';
        el.citiesSearchResults.classList.remove("hidden");
      }, 300);
    });
    el.citiesSearchResults.addEventListener("click", (e) => {
      const b = e.target.closest("[data-result-idx]");
      if (!b) return;
      const city = citiesSearchResults[Number(b.dataset.resultIdx)];
      if (!city) return;
      const c = { ...city, id: city.id || service.createCityId(city) };
      saveCityToFavorites(c);
      el.citiesSearchInput.value = "";
      el.citiesSearchResults.classList.add("hidden");
      citiesLiveAt = 0;
      refreshCitiesLive();
      showToast(`${c.name} guardada en tus ciudades.`);
    });
    const onList = (e) => {
      const open = e.target.closest("[data-city-open]");
      const save = e.target.closest("[data-city-save]");
      const del = e.target.closest("[data-city-del]");
      const pool = [...state.favorites, ...state.history];
      if (save) {
        const c = pool.find((x) => x.id === save.dataset.citySave);
        if (c) saveCityToFavorites(c);
        return;
      }
      if (del) {
        if (del.dataset.kind === "saved") removeCityFavorite(del.dataset.cityDel);
        else {
          state.history = state.history.filter((c) => c.id !== del.dataset.cityDel);
          saveStorage(STORAGE_KEYS.history, state.history);
          renderCitiesTab();
        }
        return;
      }
      if (open && !citiesEditing) {
        const c = pool.find((x) => x.id === open.dataset.cityOpen);
        if (c) {
          closeCitiesSheet();
          loadCityWeather(c);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      }
    };
    el.citiesSaved.addEventListener("click", onList);
    el.citiesHistory.addEventListener("click", onList);
    el.citiesHistoryClear.addEventListener("click", () => {
      state.history = state.history.filter((c) => isCityFavorite(c));
      saveStorage(STORAGE_KEYS.history, state.history);
      renderCitiesTab();
    });
  }

  /* ---------- Deslizar en la cabecera de «Hoy» para cambiar de ciudad ---------- */
  function bindCitySwipe() {
    const zone = document.getElementById("ahora");
    if (!zone) return;
    let sx = 0, sy = 0, st = 0, track = false;
    zone.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches.length !== 1) return (track = false);
        const t = e.touches[0];
        // Lejos de los bordes, para no pisar el gesto de «atrás» de Safari
        track = t.clientX > 28 && t.clientX < window.innerWidth - 28;
        sx = t.clientX; sy = t.clientY; st = Date.now();
      },
      { passive: true }
    );
    zone.addEventListener(
      "touchend",
      (e) => {
        if (!track) return;
        track = false;
        const t = e.changedTouches[0];
        const dx = t.clientX - sx, dy = t.clientY - sy;
        if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5 || Date.now() - st > 800) return;
        const list = state.favorites;
        if (!list.length) return;
        const i = list.findIndex((c) => c.id === state.currentCity.id);
        let next;
        if (i === -1) next = dx < 0 ? 0 : list.length - 1;
        else next = (i + (dx < 0 ? 1 : -1) + list.length) % list.length;
        if (list[next].id === state.currentCity.id) return;
        zone.classList.remove("swipe-left", "swipe-right");
        void zone.offsetWidth;
        zone.classList.add(dx < 0 ? "swipe-left" : "swipe-right");
        loadCityWeather(list[next]);
      },
      { passive: true }
    );
    zone.addEventListener("animationend", () => zone.classList.remove("swipe-left", "swipe-right"));
  }

  function updateFavoriteStar() {
    const fav = isCityFavorite(state.currentCity);
    el.favoriteToggleBtn.classList.toggle("is-favorite", fav);
    el.favoriteToggleBtn.setAttribute("aria-pressed", String(fav));
    el.favoriteToggleBtn.title = fav ? "Quitar de favoritos" : "Guardar en favoritos";
  }

  function findCurrentHourIndex(hourlyTimes, currentTimeIso) {
    if (!Array.isArray(hourlyTimes) || !hourlyTimes.length) return 0;
    const prefix = (currentTimeIso || "").slice(0, 13);
    const exactIdx = hourlyTimes.findIndex((t) => t.startsWith(prefix));
    return exactIdx >= 0 ? exactIdx : 0;
  }

  // Aviso de viento estimado con las rachas previstas (no es un aviso oficial)
  function renderWindAlert(weather) {
    if (!el.windAlert) return;
    const { hourly, current } = weather;
    const gusts = hourly.wind_gusts_10m || [];
    const start = findCurrentHourIndex(hourly.time, current.time);
    let max = 0;
    let at = -1;
    for (let i = start; i < Math.min(gusts.length, start + 24); i++) {
      if (Number(gusts[i]) > max) {
        max = Number(gusts[i]);
        at = i;
      }
    }
    if (max < 60 || at < 0) {
      el.windAlert.className = "wind-alert hidden";
      el.windAlert.textContent = "";
      return;
    }
    const level = max >= 100 ? "rojo" : max >= 80 ? "naranja" : "amarillo";
    const when = at === start ? "ahora" : `hacia las ${extractTimeHHMM(hourly.time[at])}`;
    el.windAlert.className = `wind-alert level-${level}`;
    el.windAlert.textContent = `⚠️ Aviso de viento (estimado): rachas de hasta ${service.formatWind(max, state.unit)} ${when}`;
  }

  function renderCurrentWeather(weather, airQuality) {
    const { current, hourly, daily } = weather;
    const isDay = Boolean(current.is_day);
    const meta = codes.getWeatherMeta(current.weather_code, isDay);

    el.body.className = meta.theme;
    if (cat) cat.setTheme(meta.theme);
    setWeatherScene(meta.theme);
    if (audio) {
      audio.updateTheme(meta.theme, current.wind_speed_10m);
      syncTopbarControls();
    }

    el.currentCityName.textContent = state.currentCity.name;
    el.currentLocationMeta.textContent = formatCityMeta(state.currentCity);
    el.currentDateTime.textContent = formatLocalDateTime(current.time);

    el.currentWeatherIcon.innerHTML = codes.getWeatherIconSvg(current.weather_code, isDay, 58);
    const shownTemp = state.showFeels ? current.apparent_temperature ?? current.temperature_2m : current.temperature_2m;
    el.currentTemp.textContent = service.formatTemp(shownTemp, state.unit, false);
    document.querySelectorAll(".temp-mode-btn").forEach((b) => {
      const on = (b.dataset.tempMode === "feels") === state.showFeels;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", String(on));
    });
    renderWindAlert(weather);
    el.currentTempUnit.textContent = `°${state.unit}`;
    el.currentConditionText.textContent = meta.label;

    const maxToday = daily.temperature_2m_max[0];
    const minToday = daily.temperature_2m_min[0];
    el.heroMaxTemp.textContent = service.formatTemp(maxToday, state.unit);
    el.heroMinTemp.textContent = service.formatTemp(minToday, state.unit);

    const yest = service.computeYesterdayComparison(weather, state.unit);
    if (yest && (yest.comparisonText || yest.dropWarning)) {
      const parts = [yest.comparisonText, yest.dropWarning].filter(Boolean);
      el.yesterdayCompareLine.textContent = parts.join(" · ");
      el.yesterdayCompareLine.className = `yesterday-line ${yest.trend}`;
    } else {
      el.yesterdayCompareLine.className = "yesterday-line hidden";
    }

    // Calidad del aire
    const aqiVal = Math.round(airQuality?.european_aqi ?? 25);
    const aqiInfo = service.getAqiInfo(aqiVal);
    if (el.heroStats) {
      const hum = Math.round(current.relative_humidity_2m ?? 0);
      const dir = service.compassDirection(current.wind_direction_10m ?? 0);
      el.heroStats.innerHTML = `<span>💧 Humedad ${hum}%</span><span>🌬️ ${escapeHtml(dir)} ${escapeHtml(
        service.formatWind(current.wind_speed_10m, state.unit)
      )}</span>`;
    }
    el.aqiValue.textContent = `${aqiVal} ICA`;
    el.aqiBadge.textContent = aqiInfo.label;
    el.aqiMarker.style.left = `${Math.min(98, Math.max(2, aqiInfo.pct))}%`;
    el.aqiAdvice.textContent = aqiInfo.advice;
    el.aqiParticles.textContent = `PM2.5: ${airQuality?.pm2_5 ?? "--"} µg/m³ · PM10: ${
      airQuality?.pm10 ?? "--"
    } · O₃: ${airQuality?.ozone ?? "--"}`;

    // Humedad y rocío
    const hIdx = findCurrentHourIndex(hourly.time, current.time);
    const humidity = Math.round(current.relative_humidity_2m ?? 0);
    el.humidityValue.textContent = `${humidity}%`;
    el.humidityTag.textContent = service.getHumidityLabel(humidity);
    el.humidityBar.style.width = `${Math.min(100, Math.max(0, humidity))}%`;
    const dewC = hourly.dew_point_2m ? hourly.dew_point_2m[hIdx] : null;
    el.dewPointLabel.textContent =
      dewC !== null
        ? `Punto de rocío: ${service.formatTemp(dewC, state.unit)}${state.unit}`
        : "Punto de rocío: --";

    // Viento
    const windDeg = current.wind_direction_10m ?? 0;
    el.windSpeedValue.textContent = service.formatWind(current.wind_speed_10m, state.unit);
    el.windDirLabel.textContent = service.compassDirection(windDeg);
    el.windArrow.style.transform = `rotate(${windDeg}deg)`;
    el.windGustsLabel.textContent = `Rachas: ${service.formatWind(current.wind_gusts_10m, state.unit)}`;

    // UV
    const currentUv = hourly.uv_index ? hourly.uv_index[hIdx] : daily.uv_index_max[0];
    const uvInfo = service.getUvInfo(currentUv);
    el.uvValue.textContent = (Number(currentUv) || 0).toFixed(1);
    el.uvLevelBadge.textContent = uvInfo.label;
    el.uvBar.style.width = `${Math.max(0, 100 - uvInfo.pct)}%`;
    el.uvAdviceLabel.textContent =
      Number(currentUv) >= 3 ? "Usa protector solar en horas centrales" : "Radiación baja ahora";

    // Presión, nubosidad y visibilidad
    const pressure = Math.round(current.surface_pressure ?? 1013);
    el.pressureValue.textContent = `${pressure} hPa`;
    el.pressureTag.textContent = service.getPressureLabel(pressure);
    el.cloudCoverLabel.textContent = `Nubosidad: ${Math.round(current.cloud_cover ?? 0)}%`;
    const visMeters = hourly.visibility ? hourly.visibility[hIdx] : 15000;
    el.visibilityValue.textContent = `Visibilidad: ${(Number(visMeters) / 1000).toFixed(1)} km`;

    // Ciclo solar y fase lunar
    const sunrise = daily.sunrise[0];
    const sunset = daily.sunset[0];
    el.sunriseTime.textContent = extractTimeHHMM(sunrise);
    el.sunsetTime.textContent = extractTimeHHMM(sunset);
    el.daylightDuration.textContent = computeDaylightDuration(sunrise, sunset);
    updateSunArcDot(current.time, sunrise, sunset);

    const moon = service.getMoonPhaseInfo(current.time);
    el.moonPhaseLabel.textContent = `${moon.emoji} ${moon.name} (${moon.illumination}% ilum.)`;
    const heroSunTimes = document.getElementById("heroSunTimes");
    const heroMoon = document.getElementById("heroMoon");
    if (heroSunTimes) heroSunTimes.textContent = `${extractTimeHHMM(sunrise)} · ${extractTimeHHMM(sunset)}`;
    if (heroMoon) {
      heroMoon.textContent = moon.emoji;
      heroMoon.title = `${moon.name} (${moon.illumination}% ilum.)`;
    }

    // Actualizar temperatura cacheada en favoritos
    const favIdx = state.favorites.findIndex((f) => f.id === state.currentCity.id);
    if (favIdx >= 0) {
      state.favorites[favIdx].lastTempC = current.temperature_2m;
      saveStorage(STORAGE_KEYS.favorites, state.favorites);
    }

    updateFavoriteStar();
    renderFavorites();
  }

  function getHourlyMetricReading(item, metric) {
    if (metric === "rain") {
      return { num: item.rainProb, display: `${Math.round(item.rainProb)}%` };
    }
    if (metric === "feels") {
      const v = service.convertTemp(item.feelsC ?? item.tempC, state.unit);
      return { num: v, display: `${Math.round(v)}°` };
    }
    if (metric === "wind") {
      const val = state.unit === "F" ? Math.round(item.windKmh * 0.621371) : Math.round(item.windKmh);
      return { num: val, display: state.unit === "F" ? `${val} mph` : `${val} km/h` };
    }
    if (metric === "clouds") {
      return { num: item.clouds, display: `${Math.round(item.clouds)}%` };
    }
    if (metric === "uv") {
      return { num: item.uv, display: Number(item.uv).toFixed(1) };
    }
    const tempVal = service.convertTemp(item.tempC, state.unit);
    return { num: tempVal, display: `${Math.round(tempVal)}°` };
  }

  function renderHourlyForecast(weather) {
    const { hourly, current } = weather;
    const startIdx = findCurrentHourIndex(hourly.time, current.time);
    const sliceEnd = Math.min(hourly.time.length, startIdx + 48);
    const items = [];

    for (let i = startIdx; i < sliceEnd; i++) {
      const iso = hourly.time[i];
      const hhmm = extractTimeHHMM(iso);
      const isNow = i === startIdx;
      items.push({
        label: isNow ? "Ahora" : hhmm,
        isNow,
        tempC: hourly.temperature_2m[i],
        feelsC: hourly.apparent_temperature ? hourly.apparent_temperature[i] : null,
        rainProb: hourly.precipitation_probability ? hourly.precipitation_probability[i] : 0,
        windKmh: hourly.wind_speed_10m ? hourly.wind_speed_10m[i] : current.wind_speed_10m,
        clouds: hourly.cloud_cover ? hourly.cloud_cover[i] : current.cloud_cover,
        uv: hourly.uv_index ? hourly.uv_index[i] : 0,
        code: hourly.weather_code[i],
        isDay: hourly.is_day ? Boolean(hourly.is_day[i]) : true,
      });
    }

    const metric = state.hourlyMetric;
    const metricMeta = HOURLY_METRIC_META[metric] || HOURLY_METRIC_META.temp;
    el.hourlyMetricSubtitle.textContent = metricMeta.subtitle;
    if (!items.length) {
      el.hourlyStrip.innerHTML = "";
      return;
    }

    // Columnas estrechas alineadas con la línea: muchas horas a la vista
    const colW = 50;
    const n = items.length;
    const width = n * colW;
    const chartH = 92;
    const readings = items.map((h) => getHourlyMetricReading(h, metric));
    const values = readings.map((r) => Number(r.num) || 0);
    const minV = metric === "temp" || metric === "feels" ? Math.min(...values) : 0;
    const maxV = metric === "rain" || metric === "clouds" ? 100 : Math.max(minV + 2, ...values);
    const span = Math.max(1, maxV - minV);
    const cx = (i) => i * colW + colW / 2;
    const cy = (v) => 24 + (1 - (v - minV) / span) * (chartH - 34);
    const linePath = values.map((v, i) => `${i ? "L" : "M"}${cx(i).toFixed(1)} ${cy(v).toFixed(1)}`).join(" ");
    const areaPath = `${linePath} L${cx(n - 1).toFixed(1)} ${chartH} L${cx(0).toFixed(1)} ${chartH} Z`;

    const dayMarks = [];
    const tops = items
      .map((h, i) => {
        const iso = hourly.time[startIdx + i];
        const isMidnight = !h.isNow && iso.slice(11, 13) === "00";
        if (isMidnight) dayMarks.push(i);
        const label = isMidnight ? shortDayName(iso.slice(0, 10), 2) : h.label;
        return `
          <div class="hcol${h.isNow ? " now" : ""}${isMidnight ? " newday" : ""}">
            <span class="hcol-time">${escapeHtml(label)}</span>
            <span class="hcol-icon">${codes.getWeatherIconSvg(h.code, h.isDay, 26)}</span>
          </div>`;
      })
      .join("");

    const bottoms = items
      .map((h) => {
        const sub =
          metric === "temp"
            ? h.rainProb >= 10
              ? `💧${h.rainProb}%`
              : ""
            : service.formatTemp(h.tempC, state.unit);
        const feels =
          metric === "temp" && h.feelsC !== null && h.feelsC !== undefined
            ? `<span class="hcol-feels">${h.isNow ? "Sens. " : ""}${escapeHtml(service.formatTemp(h.feelsC, state.unit))}</span>`
            : "";
        return `
          <div class="hcol${h.isNow ? " now" : ""}">
            <span class="hcol-sub">${escapeHtml(sub) || "&nbsp;"}</span>
            ${feels}
          </div>`;
      })
      .join("");

    const valueLabels = readings
      .map(
        (r, i) => `
        <circle cx="${cx(i).toFixed(1)}" cy="${cy(values[i]).toFixed(1)}" r="${items[i].isNow ? 4 : 2.6}" fill="${metricMeta.color}" />
        <text x="${cx(i).toFixed(1)}" y="${(cy(values[i]) - 8).toFixed(1)}" text-anchor="middle" fill="#f8fafc" font-size="${
          metric === "wind" ? 11 : 13
        }" font-weight="700">${escapeHtml(metric === "wind" ? String(Math.round(values[i])) : r.display)}</text>`
      )
      .join("");
    const separators = dayMarks
      .map((i) => `<line x1="${i * colW}" y1="0" x2="${i * colW}" y2="${chartH}" stroke="rgba(255,255,255,0.25)" stroke-dasharray="3 4" />`)
      .join("");

    const prevScroll = el.hourlyStrip.scrollLeft;
    el.hourlyStrip.innerHTML = `
      <div class="hourly-inner" style="width:${width}px">
        <div class="hcols" style="grid-template-columns: repeat(${n}, ${colW}px)">${tops}</div>
        <svg class="hourly-line" width="${width}" height="${chartH}" viewBox="0 0 ${width} ${chartH}" role="img" aria-label="${escapeHtml(
      metricMeta.subtitle
    )}">
          <defs>
            <linearGradient id="hourlyAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="${metricMeta.areaTop}" stop-opacity="0.35"/>
              <stop offset="100%" stop-color="${metricMeta.areaBottom}" stop-opacity="0"/>
            </linearGradient>
          </defs>
          ${separators}
          <path d="${areaPath}" fill="url(#hourlyAreaGrad)" />
          <path d="${linePath}" fill="none" stroke="${metricMeta.color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
          ${valueLabels}
        </svg>
        <div class="hcols" style="grid-template-columns: repeat(${n}, ${colW}px)">${bottoms}</div>
      </div>`;
    el.hourlyStrip.scrollLeft = prevScroll;
  }

  function formatDayName(isoDay, index) {
    if (index === 0) return "Hoy";
    if (index === 1) return "Mañana";
    const [y, m, d] = isoDay.split("-").map(Number);
    const dateObj = new Date(y, m - 1, d);
    return dateObj.toLocaleDateString("es-ES", { weekday: "long" });
  }

  function formatShortDate(isoDay) {
    const [y, m, d] = isoDay.split("-").map(Number);
    const dateObj = new Date(y, m - 1, d);
    return dateObj.toLocaleDateString("es-ES", { day: "numeric", month: "short" });
  }

  function shortDayName(isoDay, index) {
    if (index === 0) return "Hoy";
    if (index === 1) return "Mañana";
    const [y, m, d] = isoDay.split("-").map(Number);
    const name = new Date(y, m - 1, d).toLocaleDateString("es-ES", { weekday: "short" });
    return name.replace(".", "");
  }

  // Cielo de noche de un día: lo peor entre las 21:00 y las 05:00 siguientes
  function nightCodeFor(weather, isoDay) {
    const { hourly } = weather;
    const [y, m, d] = isoDay.split("-").map(Number);
    const next = new Date(y, m - 1, d + 1);
    const nextIso = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-${String(next.getDate()).padStart(2, "0")}`;
    let code = null;
    hourly.time.forEach((t, i) => {
      const hr = Number(t.slice(11, 13));
      const inNight = (t.startsWith(isoDay) && hr >= 21) || (t.startsWith(nextIso) && hr <= 5);
      if (inNight && hourly.weather_code[i] !== undefined) {
        code = code === null ? hourly.weather_code[i] : Math.max(code, hourly.weather_code[i]);
      }
    });
    return code;
  }

  // 16 días en columnas (más ayer), con línea de máximas y de mínimas
  function renderDailyForecast(weather) {
    const { daily } = weather;
    const y = weather.yesterday;
    const off = y ? 1 : 0;
    const days = daily.time.map((iso, idx) => ({
      iso,
      idx,
      code: daily.weather_code[idx],
      max: daily.temperature_2m_max[idx],
      min: daily.temperature_2m_min[idx],
      rain: daily.precipitation_probability_max[idx] ?? 0,
    }));
    if (y) days.unshift({ iso: y.time, idx: -1, code: y.weather_code, max: y.max, min: y.min, rain: null, past: true });

    const n = days.length;
    const colW = 62;
    const width = n * colW;
    const chartH = 118;
    const lo = Math.min(...days.map((d) => d.min));
    const hi = Math.max(...days.map((d) => d.max));
    const span = Math.max(1, hi - lo);
    const yPos = (v) => 22 + (1 - (v - lo) / span) * (chartH - 44);
    const cx = (i) => i * colW + colW / 2;
    const sel = Math.min(Math.max(0, state.expandedDayIndex), daily.time.length - 1);

    const pathFrom = (key, from) =>
      days
        .slice(from)
        .map((d, k) => `${k ? "L" : "M"}${cx(k + from).toFixed(1)} ${yPos(d[key]).toFixed(1)}`)
        .join(" ");
    const pastSeg = (key, color) =>
      off
        ? `<path d="M${cx(0).toFixed(1)} ${yPos(days[0][key]).toFixed(1)} L${cx(1).toFixed(1)} ${yPos(days[1][key]).toFixed(1)}" fill="none" stroke="${color}" stroke-width="2.2" stroke-dasharray="4 4" opacity="0.7" />`
        : "";
    const labels = (key, color, dy) =>
      days
        .map(
          (d, i) => `
        <circle cx="${cx(i).toFixed(1)}" cy="${yPos(d[key]).toFixed(1)}" r="3" fill="${color}" opacity="${d.past ? 0.6 : 1}" />
        <text x="${cx(i).toFixed(1)}" y="${(yPos(d[key]) + dy).toFixed(1)}" text-anchor="middle" fill="#f8fafc" font-size="12" font-weight="700" opacity="${d.past ? 0.6 : 1}">${escapeHtml(
            service.formatTemp(d[key], state.unit)
          )}</text>`
        )
        .join("");

    const cols = days
      .map((d) => {
        const meta = codes.getWeatherMeta(d.code, true);
        const [, m, dd] = d.iso.split("-");
        const name = d.past ? "Ayer" : shortDayName(d.iso, d.idx);
        const selected = !d.past && d.idx === sel;
        return `
          <button type="button" class="day-col${selected ? " selected" : ""}${d.past ? " past" : ""}" ${
          d.past ? "disabled" : `data-day-idx="${d.idx}" aria-pressed="${selected}"`
        } aria-label="${escapeHtml(`${d.past ? "Ayer" : formatDayName(d.iso, d.idx)} ${formatShortDate(d.iso)}: ${meta.label}`)}">
            <span class="day-col-name">${escapeHtml(name)}</span>
            <span class="day-col-date">${Number(dd)}/${Number(m)}</span>
            <span class="day-col-icon">${codes.getWeatherIconSvg(d.code, true, 30)}</span>
            <span class="day-col-rain">${d.rain ? `💧${d.rain}%` : "&nbsp;"}</span>
          </button>`;
      })
      .join("");

    const nights = days
      .map((d) => {
        const nc = nightCodeFor(weather, d.iso);
        const code = nc === null ? d.code : nc;
        return `<span class="day-night${d.past ? " past" : ""}" title="${escapeHtml(codes.getWeatherMeta(code, false).label)}">${codes.getWeatherIconSvg(code, false, 26)}</span>`;
      })
      .join("");

    const prevScroll = el.dailyList.scrollLeft;
    el.dailyList.innerHTML = `
      <div class="daily-inner" style="width:${width}px">
        <div class="daily-cols" style="grid-template-columns: repeat(${n}, ${colW}px)">${cols}</div>
        <svg class="daily-chart" width="${width}" height="${chartH}" viewBox="0 0 ${width} ${chartH}" aria-hidden="true">
          <rect x="${(sel + off) * colW}" y="0" width="${colW}" height="${chartH}" rx="10" fill="rgba(255,255,255,0.1)" />
          ${pastSeg("max", "#fb923c")}
          ${pastSeg("min", "#60a5fa")}
          <path d="${pathFrom("max", off)}" fill="none" stroke="#fb923c" stroke-width="2.4" stroke-linejoin="round" />
          <path d="${pathFrom("min", off)}" fill="none" stroke="#60a5fa" stroke-width="2.4" stroke-linejoin="round" />
          ${labels("max", "#fb923c", -9)}
          ${labels("min", "#60a5fa", 18)}
        </svg>
        <div class="daily-nights" style="grid-template-columns: repeat(${n}, ${colW}px)" aria-label="Cielo por la noche">${nights}</div>
      </div>
      <div class="daily-legend"><span class="lg-day">Arriba: día</span> · <span class="lg-night">abajo: noche</span></div>`;
    el.dailyList.scrollLeft = prevScroll;

    const idx = sel;
    const meta = codes.getWeatherMeta(daily.weather_code[idx], true);
    const nightCode = nightCodeFor(weather, daily.time[idx]);
    const rainSum = daily.precipitation_sum ? daily.precipitation_sum[idx] : 0;
    const windMax = daily.wind_speed_10m_max ? daily.wind_speed_10m_max[idx] : 0;
    const uvMax = daily.uv_index_max ? daily.uv_index_max[idx] : 0;
    el.dailyDetail.innerHTML = `
      <p class="daily-detail-title">${escapeHtml(formatDayName(daily.time[idx], idx))}, ${escapeHtml(
      formatShortDate(daily.time[idx])
    )} · ${escapeHtml(meta.label)}</p>
      <div class="day-details">
        <div class="day-detail-box"><span>Máx. / Mín.</span>${escapeHtml(service.formatTemp(daily.temperature_2m_max[idx], state.unit))} / ${escapeHtml(
      service.formatTemp(daily.temperature_2m_min[idx], state.unit)
    )}</div>
        <div class="day-detail-box"><span>Noche</span>${escapeHtml(
          codes.getWeatherMeta(nightCode === null ? daily.weather_code[idx] : nightCode, false).label
        )}</div>
        <div class="day-detail-box"><span>Lluvia</span>${daily.precipitation_probability_max[idx] ?? 0}% · ${Number(rainSum).toFixed(1)} mm</div>
        <div class="day-detail-box"><span>Viento máx.</span>${escapeHtml(service.formatWind(windMax, state.unit))}</div>
        <div class="day-detail-box"><span>UV máx.</span>${Number(uvMax).toFixed(1)}</div>
        <div class="day-detail-box"><span>Sol</span>${escapeHtml(extractTimeHHMM(daily.sunrise[idx]))} – ${escapeHtml(
      extractTimeHHMM(daily.sunset[idx])
    )}</div>
      </div>`;
  }

  // Tarjetas Hoy y Mañana
  function renderTodayTomorrow(weather) {
    if (!el.todayTomorrow) return;
    const { daily } = weather;
    const card = (idx, title) => {
      if (daily.time[idx] === undefined) return "";
      const meta = codes.getWeatherMeta(daily.weather_code[idx], true);
      const rain = daily.precipitation_probability_max[idx] ?? 0;
      let note = `${meta.label}. Lluvia ${rain}%.`;
      if (idx === 1) {
        const diff = Math.round(daily.temperature_2m_max[1] - daily.temperature_2m_max[0]);
        const cmp = diff === 0 ? "Máxima igual que hoy" : `${Math.abs(diff)}° ${diff > 0 ? "más calor" : "más frío"} que hoy`;
        note = `${meta.label}. ${cmp}.`;
      }
      return `
        <article class="tt-card">
          <div class="tt-top">
            <span class="tt-title">${title}</span>
            <span class="tt-temps">${escapeHtml(service.formatTemp(daily.temperature_2m_max[idx], state.unit))} / ${escapeHtml(
        service.formatTemp(daily.temperature_2m_min[idx], state.unit)
      )}</span>
            <span class="tt-icon">${codes.getWeatherIconSvg(daily.weather_code[idx], true, 30)}</span>
          </div>
          <p class="tt-note">${escapeHtml(note)}</p>
        </article>`;
    };
    el.todayTomorrow.innerHTML = card(0, "Hoy") + card(1, "Mañana");
  }

  // Índices de vida diaria
  function renderLifeIndices(weather, airQuality) {
    if (!el.lifeGrid) return;
    const { current, hourly, daily } = weather;
    const nowIdx = findCurrentHourIndex(hourly.time, current.time);
    const rain12 = Math.max(0, ...(hourly.precipitation_probability || []).slice(nowIdx, nowIdx + 12));
    const uv = Number(daily.uv_index_max?.[0] || 0);
    const uvInfo = service.getUvInfo(uv);
    const win = service.buildActivityWindows(weather);
    const outfit = service.buildOutfitAdvice(weather);
    const aqiVal = Math.round(airQuality?.european_aqi ?? 25);
    const vis = Number(hourly.visibility?.[nowIdx] ?? 15000);
    const wind = Number(current.wind_speed_10m || 0);
    const code = Number(current.weather_code || 0);
    const feels = Number(current.apparent_temperature ?? current.temperature_2m);

    let drive = "Buena";
    if (code >= 95 || (code >= 71 && code <= 77) || vis < 1000) drive = "Precaución";
    else if (wind >= 50) drive = "Viento fuerte";
    else if (Number(current.precipitation || 0) > 0) drive = "Calzada mojada";

    let comfort = "Agradable";
    if (feels <= 5) comfort = "Frío";
    else if (feels <= 12) comfort = "Fresco";
    else if (feels >= 32) comfort = "Calor fuerte";
    else if (feels >= 27) comfort = "Calor";

    const sport = win.sport.score;
    const items = [
      { icon: outfit[0]?.icon || "🧥", title: "Ropa", value: outfit[0]?.label || "—" },
      { icon: "☂️", title: "Paraguas", value: rain12 >= 40 ? "Llévalo" : "No hace falta", note: `${rain12}% en 12 h` },
      { icon: "🧴", title: "Sol", value: uv >= 5 ? "Protector" : uvInfo.label, note: `UV ${uv.toFixed(0)}` },
      { icon: "🏃", title: "Deporte", value: sport >= 8 ? "Ideal" : sport >= 6 ? "Bien" : sport >= 4 ? "Regular" : "Mejor no", note: win.sport.timeRange },
      { icon: "🧺", title: "Tender ropa", value: win.laundry.badge },
      { icon: "🍃", title: "Aire", value: service.getAqiInfo(aqiVal).label, note: `ICA ${aqiVal}` },
      { icon: "🌡️", title: "Confort", value: comfort, note: `Sensación ${service.formatTemp(feels, state.unit)}` },
      { icon: "🚗", title: "Conducir", value: drive },
    ];
    el.lifeGrid.innerHTML = items
      .map(
        (it) => `
        <div class="life-item">
          <span class="life-icon" aria-hidden="true">${it.icon}</span>
          <strong class="life-value">${escapeHtml(it.value)}</strong>
          <span class="life-title">${escapeHtml(it.title)}${it.note ? ` · ${escapeHtml(it.note)}` : ""}</span>
        </div>`
      )
      .join("");
  }

  // Barra inferior: marca la sección visible
  function setupTabbar() {
    const tabs = Array.from(document.querySelectorAll(".tabbar .tab:not(.tab-sheet)"));
    if (!tabs.length || !("IntersectionObserver" in window)) return;
    const mark = (id) => tabs.forEach((t) => t.classList.toggle("active", t.dataset.tab === id));
    let lockUntil = 0; // tras tocar una pestaña, se queda marcada mientras se desplaza
    tabs.forEach((t) =>
      t.addEventListener("click", () => {
        mark(t.dataset.tab);
        lockUntil = Date.now() + 1500;
      })
    );
    const obs = new IntersectionObserver(
      (entries) => {
        if (Date.now() < lockUntil) return;
        entries.forEach((e) => {
          if (e.isIntersecting) mark(e.target.id);
        });
      },
      { rootMargin: "-40% 0px -55% 0px" }
    );
    tabs.forEach((t) => {
      const target = document.getElementById(t.dataset.tab);
      if (target) obs.observe(target);
    });
  }

  let duelRequestCounter = 0;
  async function renderFavoritesDuel() {
    if (!el.duelList) return;
    const cities = state.favorites.slice(0, 6);
    if (!cities.length) {
      el.duelWinnerSubtitle.textContent = "Guarda al menos 2 ciudades favoritas para compararlas";
      el.duelList.innerHTML = "";
      return;
    }

    const reqId = ++duelRequestCounter;
    el.duelWinnerSubtitle.textContent = "Analizando tus ciudades favoritas...";

    try {
      const results = await Promise.all(
        cities.map(async (city) => {
          const w =
            state.weather && city.id === state.currentCity.id
              ? state.weather
              : await service.fetchWeather(city, state.demoMode);
          const score = service.computeComfortScore(w);
          const meta = codes.getWeatherMeta(w.current.weather_code, Boolean(w.current.is_day));
          return { city, weather: w, score, meta };
        })
      );

      if (reqId !== duelRequestCounter) return;

      results.sort((a, b) => b.score - a.score);
      const top = results[0];
      el.duelWinnerSubtitle.textContent = `🏆 Mejor tiempo ahora: ${top.city.name} (${service.formatTemp(
        top.weather.current.temperature_2m,
        state.unit
      )} · ${top.meta.label})`;

      el.duelList.innerHTML = results
        .map((item, idx) => {
          const medal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `${idx + 1}.`;
          const tempStr = service.formatTemp(item.weather.current.temperature_2m, state.unit);
          return `
            <button type="button" class="duel-row ${idx === 0 ? "winner" : ""}" data-duel-id="${escapeHtml(
            item.city.id
          )}">
              <span class="duel-rank">${medal}</span>
              <div>
                <span class="duel-city-name">${escapeHtml(item.city.name)}</span>
                <span class="duel-cond">${escapeHtml(item.meta.label)}</span>
              </div>
              <span class="duel-temp">${escapeHtml(tempStr)}</span>
              <div class="duel-score-track" aria-hidden="true">
                <div class="duel-score-fill" style="width: ${item.score}%"></div>
              </div>
              <span class="duel-score-val">${item.score}/100</span>
            </button>
          `;
        })
        .join("");
    } catch (_e) {
      if (reqId === duelRequestCounter) {
        el.duelWinnerSubtitle.textContent = "No se pudo completar la comparativa ahora.";
      }
    }
  }

  // El cielo (foto y partículas) solo ocupa hasta el final del bloque «Ahora»
  function fitSkyToHero() {
    const hero = document.getElementById("ahora");
    if (!hero) return;
    const bottom = hero.getBoundingClientRect().bottom + window.scrollY + 40;
    document.documentElement.style.setProperty("--sky-h", `${Math.round(bottom)}px`);
  }

  function renderAll() {
    if (!state.weather) return;
    renderCurrentWeather(state.weather, state.airQuality);
    renderTodayTomorrow(state.weather);
    renderLifeIndices(state.weather, state.airQuality);
    renderHourlyForecast(state.weather);
    renderDailyForecast(state.weather);
    renderFavoritesDuel();
    if (extras) extras.update();
    requestAnimationFrame(fitSkyToHero);
  }

  // Aviso de lluvia en las próximas 2 horas; el gato saca el paraguas si hay lluvia
  async function updateRainSoon(city) {
    const line = document.getElementById("rainSoonLine");
    line.classList.add("hidden");
    if (cat) cat.setRainSoon(null);
    if (state.demoMode) return;
    try {
      const res = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${city.latitude}&longitude=${city.longitude}&minutely_15=precipitation&forecast_minutely_15=9&timezone=auto`
      );
      if (!res.ok) return;
      const m15 = (await res.json()).minutely_15;
      const rain = m15.precipitation;
      if (state.currentCity.id !== city.id) return;
      const i = rain.findIndex((mm) => mm >= 0.1);
      let text = "Sin lluvia en las próximas 2 horas";
      if (i === 0) text = "Lluvia ahora";
      if (i > 0) text = `Lluvia en unos ${i * 15} minutos`;
      line.textContent = text;
      line.className = `rain-soon ${i === 0 ? "rain-now" : i > 0 ? "rain-later" : "rain-none"}`;
      if (cat) cat.setRainSoon(i >= 0 ? i * 15 : null);
      if (extras && i >= 0) extras.setRainSoon(i * 15);
    } catch (_e) {
      // Sin datos: la línea se queda oculta
    }
  }

  async function loadCityWeather(city) {
    state.currentCity = {
      ...city,
      id: city.id || service.createCityId(city),
    };
    saveStorage(STORAGE_KEYS.lastCity, state.currentCity);

    state.isLoading = true;
    el.refreshBtn.classList.add("spinning");
    renderFavorites();

    try {
      const [weather, airQuality] = await Promise.all([
        service.fetchWeather(state.currentCity, state.demoMode),
        service.fetchAirQuality(state.currentCity, state.demoMode),
      ]);
      const nowStr = new Date().toLocaleTimeString("es-ES", {
        hour: "2-digit",
        minute: "2-digit",
      });

      // Si Open-Meteo no responde, no enseñamos datos inventados como si fueran reales.
      // Se quedan los últimos datos reales de esa ciudad, con su hora.
      if (weather.source === "demo" && lastLive && lastLive.cityId === state.currentCity.id) {
        showToast(`Sin conexión. Datos de las ${lastLive.time}.`);
        return;
      }
      state.weather = weather;
      state.airQuality = airQuality;
      if (weather.source === "live") {
        lastLive = { cityId: state.currentCity.id, time: nowStr };
        rememberCity(state.currentCity, weather.current && weather.current.temperature_2m);
        el.lastUpdatedLabel.textContent = `En tiempo real · ${nowStr}`;
      } else {
        el.lastUpdatedLabel.textContent = `Sin conexión · datos de ejemplo · ${nowStr}`;
        showToast("Sin conexión con el servicio del tiempo. Prueba a recargar.");
      }

      renderAll();
      updateRainSoon(state.currentCity);
    } catch (_err) {
      showToast("No se pudo actualizar el pronóstico en este momento.");
    } finally {
      state.isLoading = false;
      el.refreshBtn.classList.remove("spinning");
    }
  }

  function renderSearchDropdown(results) {
    state.searchResults = results;
    state.activeSearchIndex = -1;

    if (!results.length) {
      el.searchResultsList.innerHTML =
        '<li class="search-option-empty">No se encontraron ciudades con ese nombre.</li>';
      el.searchResultsList.classList.remove("hidden");
      el.searchInput.setAttribute("aria-expanded", "true");
      return;
    }

    el.searchResultsList.innerHTML = results
      .map(
        (city, idx) => `
        <li>
          <button type="button" class="search-option" data-search-idx="${idx}" role="option">
            <div>
              <div class="search-option-main">${escapeHtml(city.name)}</div>
              <div class="search-option-sub">${escapeHtml(formatCityMeta(city))}</div>
            </div>
            <span class="search-option-sub">${Number(city.latitude).toFixed(1)}°, ${Number(
          city.longitude
        ).toFixed(1)}°</span>
          </button>
        </li>
      `
      )
      .join("");

    el.searchResultsList.classList.remove("hidden");
    el.searchInput.setAttribute("aria-expanded", "true");
  }

  function closeSearchDropdown() {
    el.searchResultsList.classList.add("hidden");
    el.searchInput.setAttribute("aria-expanded", "false");
    state.activeSearchIndex = -1;
  }

  function selectCityFromSearch(idx) {
    const city = state.searchResults[idx];
    if (!city) return;
    el.searchInput.value = "";
    el.clearSearchBtn.classList.add("hidden");
    closeSearchDropdown();
    loadCityWeather(city);
  }

  function toggleFavoriteCurrent() {
    const city = state.currentCity;
    const exists = isCityFavorite(city);

    if (exists) {
      state.favorites = state.favorites.filter((f) => f.id !== city.id);
    } else {
      const entry = {
        ...city,
        lastTempC: state.weather ? state.weather.current.temperature_2m : undefined,
      };
      state.favorites = [entry, ...state.favorites].slice(0, 12);
    }

    saveStorage(STORAGE_KEYS.favorites, state.favorites);
    updateFavoriteStar();
    renderFavorites();
    renderFavoritesDuel();
  }

  /* Antes del aviso de Safari, una tarjeta propia que explica para qué es */
  const GEO_OK_KEY = "weather_app_geo_ok";
  async function geoPermission() {
    try {
      if (navigator.permissions && navigator.permissions.query) {
        return (await navigator.permissions.query({ name: "geolocation" })).state;
      }
    } catch (_e) {}
    return "prompt";
  }

  function showGeoPrompt(denied) {
    const box = document.getElementById("geoPrompt");
    if (!box) return handleGeolocation();
    document.getElementById("geoPromptTitle").textContent = denied
      ? "La ubicación está bloqueada"
      : "¿Miro el tiempo donde estás?";
    document.getElementById("geoPromptText").textContent = denied
      ? "Safari no deja a Gatiempo saber dónde estás. Puedes buscar tu ciudad arriba, o activarlo:"
      : "Uso tu ubicación solo para saber en qué ciudad estás. No se guarda ni se envía a nadie.";
    document.getElementById("geoPromptNote").textContent = denied
      ? "En Safari, toca «aA» junto a la dirección › Ajustes del sitio web › Ubicación › Permitir."
      : "Ahora Safari te pedirá permiso. Pulsa «Permitir».";
    document.getElementById("geoPromptYes").textContent = denied ? "Probar otra vez" : "Usar mi ubicación";
    box.hidden = false;
    requestAnimationFrame(() => box.classList.add("open"));
  }

  function hideGeoPrompt() {
    const box = document.getElementById("geoPrompt");
    if (!box) return;
    box.classList.remove("open");
    setTimeout(() => { if (!box.classList.contains("open")) box.hidden = true; }, 220);
  }

  async function askGeolocation() {
    const perm = await geoPermission();
    if (perm === "granted" || localStorage.getItem(GEO_OK_KEY) === "1") return handleGeolocation();
    showGeoPrompt(perm === "denied");
  }

  function bindGeoPrompt() {
    const yes = document.getElementById("geoPromptYes");
    if (!yes) return;
    yes.addEventListener("click", () => {
      hideGeoPrompt();
      handleGeolocation();
    });
    document.getElementById("geoPromptNo").addEventListener("click", hideGeoPrompt);
    document.getElementById("geoPrompt").addEventListener("click", (e) => {
      if (e.target.id === "geoPrompt") hideGeoPrompt();
    });
  }

  function handleGeolocation() {
    if (!navigator.geolocation) {
      showToast("Tu navegador no soporta geolocalización.");
      return;
    }

    showToast("Obteniendo tu ubicación actual...");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try { localStorage.setItem(GEO_OK_KEY, "1"); } catch (_e) {}
        const city = state.demoMode
          ? {
              id: service.createCityId({ latitude, longitude }),
              name: "Mi ubicación",
              admin1: `${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°`,
              country: "GPS",
              latitude,
              longitude,
              timezone: "auto",
            }
          : await service.reverseGeocode(latitude, longitude);
        showToast("");
        loadCityWeather(city);
      },
      (err) => {
        if (err.code === 1) {
          try { localStorage.removeItem(GEO_OK_KEY); } catch (_e) {}
          showToast("");
          showGeoPrompt(true);
        } else {
          showToast("No se pudo determinar tu ubicación ahora mismo.");
        }
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
    );
  }

  function bindEvents() {
    let searchTimer = null;

    el.searchInput.addEventListener("input", (e) => {
      const val = e.target.value;
      el.clearSearchBtn.classList.toggle("hidden", val.length === 0);
      clearTimeout(searchTimer);

      if (val.trim().length < 2) {
        closeSearchDropdown();
        return;
      }

      searchTimer = setTimeout(async () => {
        const results = await service.searchCities(val, state.demoMode);
        if (el.searchInput.value.trim().length >= 2) {
          renderSearchDropdown(results);
        }
      }, 280);
    });

    el.searchInput.addEventListener("keydown", (e) => {
      if (el.searchResultsList.classList.contains("hidden")) return;
      const options = el.searchResultsList.querySelectorAll(".search-option");
      if (!options.length) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        state.activeSearchIndex = (state.activeSearchIndex + 1) % options.length;
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        state.activeSearchIndex =
          (state.activeSearchIndex - 1 + options.length) % options.length;
      } else if (e.key === "Enter" && state.activeSearchIndex >= 0) {
        e.preventDefault();
        selectCityFromSearch(state.activeSearchIndex);
        return;
      } else if (e.key === "Escape") {
        closeSearchDropdown();
        return;
      }

      options.forEach((opt, i) => {
        opt.classList.toggle("active", i === state.activeSearchIndex);
      });
    });

    el.clearSearchBtn.addEventListener("click", () => {
      el.searchInput.value = "";
      el.clearSearchBtn.classList.add("hidden");
      closeSearchDropdown();
      el.searchInput.focus();
    });

    el.searchResultsList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-search-idx]");
      if (!btn) return;
      selectCityFromSearch(Number(btn.dataset.searchIdx));
    });

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".search-wrapper")) {
        closeSearchDropdown();
      }
    });

    el.geoLocationBtn.addEventListener("click", askGeolocation);
    bindGeoPrompt();

    el.unitToggleBtn.addEventListener("click", () => {
      state.unit = state.unit === "C" ? "F" : "C";
      saveStorage(STORAGE_KEYS.unit, state.unit);
      syncTopbarControls();
      renderAll();
    });

    el.demoModeBtn.addEventListener("click", () => {
      state.demoMode = !state.demoMode;
      saveStorage(STORAGE_KEYS.demoMode, state.demoMode);
      syncTopbarControls();
      loadCityWeather(state.currentCity);
    });

    if (el.ambientAudioBtn && audio) {
      el.ambientAudioBtn.addEventListener("click", () => {
        const aState = audio.getState();
        if (aState.isPlaying) {
          audio.stop();
        } else {
          const theme = el.body.className || "theme-clear-day";
          const wind = state.weather ? state.weather.current.wind_speed_10m : 10;
          const ok = audio.start(theme, wind);
          showToast(
            ok
              ? `🔊 Sonando: ${audio.getState().label}. Si no suena, quita el modo silencio y sube el volumen.`
              : "Este navegador no permite el sonido ambiente."
          );
        }
        syncTopbarControls();
      });
    }

    if (el.refreshDuelBtn) {
      el.refreshDuelBtn.addEventListener("click", () => {
        renderFavoritesDuel();
      });
    }

    if (el.duelList) {
      el.duelList.addEventListener("click", (e) => {
        const row = e.target.closest("[data-duel-id]");
        if (!row) return;
        const fav = state.favorites.find((f) => f.id === row.dataset.duelId);
        if (fav) loadCityWeather(fav);
      });
    }

    el.refreshBtn.addEventListener("click", () => {
      loadCityWeather(state.currentCity);
    });

    el.favoriteToggleBtn.addEventListener("click", toggleFavoriteCurrent);

    el.favoritesList.addEventListener("click", (e) => {
      const removeBtn = e.target.closest("[data-remove-id]");
      if (removeBtn) {
        e.stopPropagation();
        const removeId = removeBtn.dataset.removeId;
        state.favorites = state.favorites.filter((f) => f.id !== removeId);
        saveStorage(STORAGE_KEYS.favorites, state.favorites);
        updateFavoriteStar();
        renderFavorites();
        renderFavoritesDuel();
        return;
      }

      const chip = e.target.closest("[data-fav-id]");
      if (!chip) return;
      const fav = state.favorites.find((f) => f.id === chip.dataset.favId);
      if (fav) {
        loadCityWeather(fav);
      }
    });

    el.favoritesList.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const chip = e.target.closest("[data-fav-id]");
      if (!chip) return;
      e.preventDefault();
      const fav = state.favorites.find((f) => f.id === chip.dataset.favId);
      if (fav) loadCityWeather(fav);
    });

    el.hourlyLayerSelector.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-hourly-metric]");
      if (!btn) return;
      state.hourlyMetric = btn.dataset.hourlyMetric;
      saveStorage(STORAGE_KEYS.hourlyMetric, state.hourlyMetric);
      syncTopbarControls();
      if (state.weather) renderHourlyForecast(state.weather);
    });

    const toggleFeels = (feels) => {
      state.showFeels = typeof feels === "boolean" ? feels : !state.showFeels;
      if (state.weather) renderCurrentWeather(state.weather, state.airQuality);
    };
    document.querySelectorAll(".temp-mode-btn").forEach((b) =>
      b.addEventListener("click", () => toggleFeels(b.dataset.tempMode === "feels"))
    );
    el.currentTemp.addEventListener("click", () => toggleFeels());

    el.dailyList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-day-idx]");
      if (!btn) return;
      const idx = Number(btn.dataset.dayIdx);
      state.expandedDayIndex = idx;
      if (state.weather) {
        renderDailyForecast(state.weather);
      }
    });

    window.addEventListener("resize", () => {
      resizeWeatherCanvas();
      fitSkyToHero();
    });
  }

  function registerServiceWorker() {
    if (
      "serviceWorker" in navigator &&
      (window.location.protocol === "http:" || window.location.protocol === "https:")
    ) {
      navigator.serviceWorker
        .register("./sw.js")
        .then((reg) => reg.update())
        .catch(() => {
          // Ignorar si el registro del Service Worker no está permitido en el entorno actual
        });
    }
  }

  function init() {
    cacheElements();
    syncTopbarControls();
    renderFavorites();
    bindEvents();
    bindCitiesTab();
    bindCitySwipe();
    setupTabbar();
    registerServiceWorker();
    if ("ResizeObserver" in window && document.getElementById("ahora")) {
      new ResizeObserver(() => fitSkyToHero()).observe(document.getElementById("ahora"));
    }
    if (extras) {
      extras.init({
        getState: () => state,
        cat,
        service,
        codes,
        escapeHtml,
      });
    }
    loadCityWeather(state.currentCity);
  }

  document.addEventListener("DOMContentLoaded", init);
})(window);
