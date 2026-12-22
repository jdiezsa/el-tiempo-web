(function (global) {
  const WeatherApp = (global.WeatherApp = global.WeatherApp || {});

  const DEMO_CITIES = [
    {
      id: "demo-madrid",
      name: "Madrid",
      admin1: "Comunidad de Madrid",
      country: "España",
      latitude: 40.4168,
      longitude: -3.7038,
      timezone: "Europe/Madrid",
      baseTemp: 13,
      code: 1,
    },
    {
      id: "demo-tenerife",
      name: "Santa Cruz de Tenerife",
      admin1: "Canarias",
      country: "España",
      latitude: 28.4636,
      longitude: -16.2518,
      timezone: "Atlantic/Canary",
      baseTemp: 21,
      code: 1,
    },
    {
      id: "demo-barcelona",
      name: "Barcelona",
      admin1: "Cataluña",
      country: "España",
      latitude: 41.3874,
      longitude: 2.1686,
      timezone: "Europe/Madrid",
      baseTemp: 16,
      code: 2,
    },
    {
      id: "demo-cdmx",
      name: "Ciudad de México",
      admin1: "CDMX",
      country: "México",
      latitude: 19.4326,
      longitude: -99.1332,
      timezone: "America/Mexico_City",
      baseTemp: 21,
      code: 0,
    },
    {
      id: "demo-buenos-aires",
      name: "Buenos Aires",
      admin1: "Buenos Aires",
      country: "Argentina",
      latitude: -34.6037,
      longitude: -58.3816,
      timezone: "America/Argentina/Buenos_Aires",
      baseTemp: 24,
      code: 1,
    },
    {
      id: "demo-bogota",
      name: "Bogotá",
      admin1: "Cundinamarca",
      country: "Colombia",
      latitude: 4.711,
      longitude: -74.0721,
      timezone: "America/Bogota",
      baseTemp: 15,
      code: 61,
    },
    {
      id: "demo-lima",
      name: "Lima",
      admin1: "Lima",
      country: "Perú",
      latitude: -12.0464,
      longitude: -77.0428,
      timezone: "America/Lima",
      baseTemp: 22,
      code: 3,
    },
    {
      id: "demo-londres",
      name: "Londres",
      admin1: "Inglaterra",
      country: "Reino Unido",
      latitude: 51.5072,
      longitude: -0.1276,
      timezone: "Europe/London",
      baseTemp: 8,
      code: 63,
    },
    {
      id: "demo-tokio",
      name: "Tokio",
      admin1: "Tokio",
      country: "Japón",
      latitude: 35.6762,
      longitude: 139.6503,
      timezone: "Asia/Tokyo",
      baseTemp: 11,
      code: 0,
    },
    {
      id: "demo-ny",
      name: "Nueva York",
      admin1: "Nueva York",
      country: "Estados Unidos",
      latitude: 40.7128,
      longitude: -74.006,
      timezone: "America/New_York",
      baseTemp: 6,
      code: 71,
    },
  ];

  function createCityId(city) {
    return `${Number(city.latitude).toFixed(3)}_${Number(city.longitude).toFixed(3)}`;
  }

  function normalizeText(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }

  async function fetchJsonWithTimeout(url, timeoutMs = 8000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }

  async function searchCities(query, demoOnly = false) {
    const clean = query.trim();
    if (clean.length < 2) return [];

    if (!demoOnly) {
      try {
        const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          clean
        )}&count=7&language=es&format=json`;
        const data = await fetchJsonWithTimeout(url, 7000);
        if (Array.isArray(data.results)) {
          return data.results.map((item) => ({
            id: createCityId(item),
            name: item.name,
            admin1: item.admin1 || "",
            country: item.country || "",
            latitude: item.latitude,
            longitude: item.longitude,
            timezone: item.timezone || "auto",
          }));
        }
        return [];
      } catch (err) {
        // Si falla la red, continuamos al buscador local de ciudades demo
      }
    }

    const qNorm = normalizeText(clean);
    const localMatches = DEMO_CITIES.filter(
      (c) =>
        normalizeText(c.name).includes(qNorm) ||
        normalizeText(c.country).includes(qNorm) ||
        normalizeText(c.admin1).includes(qNorm)
    );

    if (localMatches.length > 0) {
      return localMatches.map((c) => ({ ...c, id: createCityId(c) }));
    }

    return [
      {
        id: `custom-${qNorm}`,
        name: clean,
        admin1: "Ciudad simulada",
        country: "Modo demo",
        latitude: 40.42,
        longitude: -3.7,
        timezone: "auto",
      },
    ];
  }

  async function reverseGeocode(lat, lon) {
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        lat
      )}&lon=${encodeURIComponent(lon)}&accept-language=es`;
      const data = await fetchJsonWithTimeout(url, 5500);
      const addr = data.address || {};
      const cityName =
        addr.city || addr.town || addr.village || addr.municipality || addr.state || "Mi ubicación";
      return {
        id: createCityId({ latitude: lat, longitude: lon }),
        name: cityName,
        admin1: addr.state || addr.region || "",
        country: addr.country || "",
        latitude: lat,
        longitude: lon,
        timezone: "auto",
      };
    } catch (err) {
      return {
        id: createCityId({ latitude: lat, longitude: lon }),
        name: "Mi ubicación",
        admin1: `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`,
        country: "GPS",
        latitude: lat,
        longitude: lon,
        timezone: "auto",
      };
    }
  }

  function buildDemoWeather(city) {
    const preset = DEMO_CITIES.find(
      (c) => normalizeText(c.name) === normalizeText(city.name)
    );
    const seed = Math.abs(
      Math.round((city.latitude || 40) * 13 + (city.longitude || -3) * 7 + city.name.length * 19)
    );
    const baseTemp = preset ? preset.baseTemp : 10 + (seed % 18);
    const mainCode = preset ? preset.code : [0, 1, 2, 3, 61, 80, 95][seed % 7];

    const now = new Date();
    const hourNow = now.getHours();
    const isDay = hourNow >= 7 && hourNow <= 19 ? 1 : 0;

    const hourlyTime = [];
    const hourlyTemp = [];
    const hourlyRain = [];
    const hourlyCode = [];
    const hourlyIsDay = [];
    const hourlyVisibility = [];
    const hourlyDewPoint = [];
    const hourlyUv = [];
    const hourlyWind = [];
    const hourlyClouds = [];
    const hourlyFeels = [];
    const hourlyGusts = [];

    for (let i = -24; i < 48; i++) {
      const d = new Date(now.getTime() + i * 3600 * 1000);
      d.setMinutes(0, 0, 0);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      const hh = String(d.getHours()).padStart(2, "0");
      const h = d.getHours();
      const diurnal = Math.sin(((h - 8) / 24) * Math.PI * 2) * 4.5;
      const yesterdayShift = i < 0 ? 1.8 : 0;
      const t = Number((baseTemp + yesterdayShift + diurnal + ((Math.abs(i) % 3) - 1) * 0.4).toFixed(1));
      const dayFlag = h >= 7 && h <= 19 ? 1 : 0;
      const rainy = mainCode >= 51 ? 45 + ((seed + Math.abs(i) * 7) % 45) : (seed + Math.abs(i) * 5) % 20;
      const hCode = Math.abs(i) % 5 === 0 && mainCode === 1 ? 2 : mainCode;
      const windVal = Math.round(10 + ((seed + Math.abs(i) * 3) % 16) + Math.sin(i / 3) * 3);
      const cloudVal = mainCode === 0 ? 5 + ((seed + Math.abs(i) * 3) % 15) : mainCode <= 2 ? 25 + ((seed + Math.abs(i) * 5) % 35) : 70 + ((seed + Math.abs(i) * 4) % 28);

      hourlyTime.push(`${yyyy}-${mm}-${dd}T${hh}:00`);
      hourlyTemp.push(t);
      hourlyRain.push(rainy);
      hourlyCode.push(hCode);
      hourlyIsDay.push(dayFlag);
      hourlyVisibility.push(mainCode >= 45 ? 9000 : 18000);
      hourlyDewPoint.push(Number((t - 5.5).toFixed(1)));
      hourlyUv.push(dayFlag ? Math.max(1, Math.round(6 * Math.sin(((h - 6) / 13) * Math.PI))) : 0);
      hourlyWind.push(Math.max(2, windVal));
      hourlyClouds.push(Math.min(100, Math.max(0, cloudVal)));
      hourlyFeels.push(Number((t - 1.2 - Math.max(0, windVal - 15) * 0.15).toFixed(1)));
      hourlyGusts.push(Math.round(Math.max(2, windVal) * 1.6));
    }

    const dailyTime = [];
    const dailyCode = [];
    const dailyMax = [];
    const dailyMin = [];
    const dailySunrise = [];
    const dailySunset = [];
    const dailyUv = [];
    const dailyRainProb = [];
    const dailyRainSum = [];
    const dailyWindMax = [];

    const codeCycle = [mainCode, 1, 2, 61, 0, 3, 2];

    for (let dIdx = 0; dIdx < 16; dIdx++) {
      const dayDate = new Date(now.getTime() + dIdx * 86400 * 1000);
      const yyyy = dayDate.getFullYear();
      const mm = String(dayDate.getMonth() + 1).padStart(2, "0");
      const dd = String(dayDate.getDate()).padStart(2, "0");
      const isoDay = `${yyyy}-${mm}-${dd}`;
      const c = codeCycle[(dIdx + seed) % codeCycle.length];
      const maxT = Number((baseTemp + 4 + ((dIdx + seed) % 4) - 1.5).toFixed(1));
      const minT = Number((baseTemp - 4.5 + ((dIdx + seed) % 3) - 1).toFixed(1));
      const rainProb = c >= 51 ? 65 + ((dIdx * 9) % 30) : 10 + ((dIdx * 7) % 25);

      dailyTime.push(isoDay);
      dailyCode.push(c);
      dailyMax.push(maxT);
      dailyMin.push(minT);
      dailySunrise.push(`${isoDay}T07:32`);
      dailySunset.push(`${isoDay}T18:18`);
      dailyUv.push(c === 0 || c === 1 ? 6 : 3);
      dailyRainProb.push(rainProb);
      dailyRainSum.push(c >= 51 ? Number((3.4 + (dIdx % 5) * 1.6).toFixed(1)) : 0);
      dailyWindMax.push(14 + ((seed + dIdx * 4) % 18));
    }

    return {
      source: "demo",
      timezone: city.timezone || "auto",
      current: {
        time: hourlyTime[24],
        temperature_2m: hourlyTemp[24],
        relative_humidity_2m: mainCode >= 51 ? 78 : 54,
        apparent_temperature: Number((hourlyTemp[24] - 0.8).toFixed(1)),
        is_day: isDay,
        precipitation: mainCode >= 51 ? 1.2 : 0,
        weather_code: mainCode,
        cloud_cover: mainCode === 0 ? 8 : mainCode <= 2 ? 32 : 82,
        surface_pressure: 1016,
        wind_speed_10m: 14 + (seed % 11),
        wind_direction_10m: (seed * 37) % 360,
        wind_gusts_10m: 24 + (seed % 14),
      },
      hourly: {
        time: hourlyTime,
        temperature_2m: hourlyTemp,
        precipitation_probability: hourlyRain,
        weather_code: hourlyCode,
        is_day: hourlyIsDay,
        visibility: hourlyVisibility,
        dew_point_2m: hourlyDewPoint,
        uv_index: hourlyUv,
        wind_speed_10m: hourlyWind,
        cloud_cover: hourlyClouds,
        apparent_temperature: hourlyFeels,
        wind_gusts_10m: hourlyGusts,
      },
      daily: {
        time: dailyTime,
        weather_code: dailyCode,
        temperature_2m_max: dailyMax,
        temperature_2m_min: dailyMin,
        sunrise: dailySunrise,
        sunset: dailySunset,
        uv_index_max: dailyUv,
        precipitation_probability_max: dailyRainProb,
        precipitation_sum: dailyRainSum,
        wind_speed_10m_max: dailyWindMax,
      },
      yesterday: {
        time: (() => {
          const y = new Date(now.getTime() - 86400 * 1000);
          return `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, "0")}-${String(y.getDate()).padStart(2, "0")}`;
        })(),
        weather_code: mainCode,
        max: Number((baseTemp + 4.6).toFixed(1)),
        min: Number((baseTemp - 3.8).toFixed(1)),
      },
    };
  }

  async function fetchWeather(city, forceDemo = false) {
    if (forceDemo) {
      return buildDemoWeather(city);
    }

    const params = new URLSearchParams({
      latitude: String(city.latitude),
      longitude: String(city.longitude),
      current: [
        "temperature_2m",
        "relative_humidity_2m",
        "apparent_temperature",
        "is_day",
        "precipitation",
        "weather_code",
        "cloud_cover",
        "surface_pressure",
        "wind_speed_10m",
        "wind_direction_10m",
        "wind_gusts_10m",
      ].join(","),
      hourly: [
        "temperature_2m",
        "precipitation_probability",
        "weather_code",
        "is_day",
        "visibility",
        "dew_point_2m",
        "uv_index",
        "wind_speed_10m",
        "cloud_cover",
        "apparent_temperature",
        "wind_gusts_10m",
      ].join(","),
      daily: [
        "weather_code",
        "temperature_2m_max",
        "temperature_2m_min",
        "sunrise",
        "sunset",
        "uv_index_max",
        "precipitation_probability_max",
        "precipitation_sum",
        "wind_speed_10m_max",
      ].join(","),
      timezone: "auto",
      past_days: "1",
      forecast_days: "16",
    });

    const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
    try {
      const data = await fetchJsonWithTimeout(url, 8500);
      const currentDate = (data.current?.time || "").slice(0, 10);
      const todayIdx = Math.max(
        0,
        (data.daily?.time || []).findIndex((d) => d === currentDate)
      );
      const yIdx = todayIdx - 1;
      const yesterday =
        data.daily && yIdx >= 0
          ? {
              time: data.daily.time[yIdx],
              weather_code: data.daily.weather_code[yIdx],
              max: data.daily.temperature_2m_max[yIdx],
              min: data.daily.temperature_2m_min[yIdx],
              rain: data.daily.precipitation_sum ? data.daily.precipitation_sum[yIdx] : null,
            }
          : null;
      const slicedDaily = {};
      if (data.daily) {
        Object.keys(data.daily).forEach((k) => {
          slicedDaily[k] = Array.isArray(data.daily[k])
            ? data.daily[k].slice(todayIdx, todayIdx + 16)
            : data.daily[k];
        });
      }
      return {
        source: "live",
        timezone: data.timezone || "auto",
        current: data.current,
        hourly: data.hourly,
        daily: slicedDaily,
        yesterday,
      };
    } catch (err) {
      const demo = buildDemoWeather(city);
      demo.fallbackReason = err.message || "Sin conexión con el servidor meteorológico";
      return demo;
    }
  }

  async function fetchAirQuality(city, forceDemo = false) {
    const seed = Math.abs(Math.round((city.latitude || 40) * 11 + (city.longitude || -3) * 7));
    const fallback = {
      european_aqi: 22 + (seed % 28),
      pm2_5: Number((6.4 + (seed % 11) * 0.8).toFixed(1)),
      pm10: Number((12.5 + (seed % 14) * 1.1).toFixed(1)),
      ozone: Math.round(58 + (seed % 26)),
    };

    if (forceDemo) return fallback;

    const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${encodeURIComponent(
      city.latitude
    )}&longitude=${encodeURIComponent(
      city.longitude
    )}&current=european_aqi,pm2_5,pm10,ozone&timezone=auto`;

    try {
      const data = await fetchJsonWithTimeout(url, 6500);
      return data.current || fallback;
    } catch (_err) {
      return fallback;
    }
  }

  function getAqiInfo(aqi) {
    const val = Number(aqi) || 20;
    if (val <= 20) {
      return {
        label: "Excelente",
        advice: "Aire limpio, ideal para deporte al aire libre.",
        pct: Math.max(10, (val / 100) * 100),
      };
    }
    if (val <= 40) {
      return {
        label: "Buena",
        advice: "Condiciones favorables para actividades exteriores.",
        pct: Math.min(100, (val / 100) * 100),
      };
    }
    if (val <= 60) {
      return {
        label: "Moderada",
        advice: "Aceptable para la mayoría; personas sensibles pueden notar molestias.",
        pct: Math.min(100, (val / 100) * 100),
      };
    }
    if (val <= 80) {
      return {
        label: "Regular",
        advice: "Reduce esfuerzos prolongados al aire libre si tienes sensibilidad.",
        pct: Math.min(100, (val / 100) * 100),
      };
    }
    return {
      label: "Desfavorable",
      advice: "Evita ejercicio intenso en el exterior.",
      pct: 100,
    };
  }

  function getMoonPhaseInfo(dateInput) {
    const d = dateInput ? new Date(dateInput) : new Date();
    const date = Number.isNaN(d.getTime()) ? new Date() : d;
    // Luna nueva conocida: 6 enero 2000 18:14 UTC
    const knownNewMoon = Date.UTC(2000, 0, 6, 18, 14, 0);
    const synodicMonth = 29.53058867;
    const daysSince = (date.getTime() - knownNewMoon) / 86400000;
    const age = ((daysSince % synodicMonth) + synodicMonth) % synodicMonth;
    const illumination = Math.round(((1 - Math.cos((2 * Math.PI * age) / synodicMonth)) / 2) * 100);

    if (age < 1.84) return { name: "Luna nueva", emoji: "🌑", illumination };
    if (age < 5.53) return { name: "Luna creciente", emoji: "🌒", illumination };
    if (age < 9.22) return { name: "Cuarto creciente", emoji: "🌓", illumination };
    if (age < 12.91) return { name: "Gibosa creciente", emoji: "🌔", illumination };
    if (age < 16.61) return { name: "Luna llena", emoji: "🌕", illumination };
    if (age < 20.3) return { name: "Gibosa menguante", emoji: "🌖", illumination };
    if (age < 23.99) return { name: "Cuarto menguante", emoji: "🌗", illumination };
    if (age < 27.68) return { name: "Luna menguante", emoji: "🌘", illumination };
    return { name: "Luna nueva", emoji: "🌑", illumination };
  }

  function buildSmartSummary(weather, unit) {
    const { current, hourly, daily } = weather;
    const temp = Number(current.temperature_2m);
    const wind = Number(current.wind_speed_10m || 0);
    const minToday = Number(daily.temperature_2m_min[0]);
    const maxToday = Number(daily.temperature_2m_max[0]);
    const rainProbs = (hourly.precipitation_probability || []).slice(0, 12);
    const peakRain = rainProbs.length ? Math.max(...rainProbs) : 0;
    const peakIdx = rainProbs.indexOf(peakRain);

    const parts = [];
    if (peakRain >= 45 && peakIdx >= 0 && hourly.time[peakIdx]) {
      const hhmm = hourly.time[peakIdx].includes("T") ? hourly.time[peakIdx].split("T")[1].slice(0, 5) : "";
      parts.push(`Probabilidad de lluvia del ${peakRain}% hacia las ${hhmm}; conviene llevar paraguas.`);
    } else if ((daily.precipitation_probability_max[0] || 0) < 20) {
      parts.push("No se esperan lluvias durante las próximas horas.");
    } else {
      parts.push("Posibilidad baja de precipitaciones aisladas hoy.");
    }

    if (temp <= 8 || minToday <= 4) {
      parts.push(`Ambiente frío (mínima de ${formatTemp(minToday, unit)}), recomendable ropa de abrigo.`);
    } else if (maxToday >= 27) {
      parts.push(`Jornada cálida hasta ${formatTemp(maxToday, unit)}, hidrátate bien.`);
    } else if (wind >= 28) {
      parts.push(`Viento notable de ${formatWind(wind, unit)}.`);
    } else {
      parts.push(`Temperatura máxima de ${formatTemp(maxToday, unit)} y mínima de ${formatTemp(minToday, unit)}.`);
    }

    return parts.join(" ");
  }

  function computeYesterdayComparison(weather, unit) {
    const { current, hourly } = weather;
    if (!hourly || !Array.isArray(hourly.time)) return null;

    const prefix = (current.time || "").slice(0, 13);
    const nowIdx = hourly.time.findIndex((t) => t.startsWith(prefix));
    const yesterdayIdx = nowIdx - 24;

    let comparisonText = "";
    let trend = "same";

    if (nowIdx >= 24 && yesterdayIdx >= 0 && typeof hourly.temperature_2m[yesterdayIdx] === "number") {
      const diffC = Number(current.temperature_2m) - Number(hourly.temperature_2m[yesterdayIdx]);
      const diffDisplay = unit === "F" ? Math.round((diffC * 9) / 5) : Math.round(diffC);

      if (diffDisplay >= 1) {
        trend = "warmer";
        comparisonText = `↑ ${diffDisplay}° más que ayer a esta hora`;
      } else if (diffDisplay <= -1) {
        trend = "colder";
        comparisonText = `↓ ${Math.abs(diffDisplay)}° menos que ayer a esta hora`;
      } else {
        comparisonText = "Misma temperatura que ayer";
      }
    }

    // Alerta de caída brusca en las próximas 8 horas
    let dropWarning = "";
    if (nowIdx >= 0) {
      const nextSlice = (hourly.temperature_2m || []).slice(nowIdx, nowIdx + 9);
      if (nextSlice.length > 2) {
        const minNext = Math.min(...nextSlice);
        const dropC = Number(current.temperature_2m) - minNext;
        if (dropC >= 5) {
          const dropDisp = unit === "F" ? Math.round((dropC * 9) / 5) : Math.round(dropC);
          dropWarning = `Caída de ${dropDisp}° en las próximas horas`;
        }
      }
    }

    return { comparisonText, dropWarning, trend };
  }

  function buildOutfitAdvice(weather) {
    const { current, hourly, daily } = weather;
    const temp = Number(current.temperature_2m);
    const wind = Number(current.wind_speed_10m || 0);
    const minToday = Number(daily.temperature_2m_min[0]);
    const prefix = (current.time || "").slice(0, 13);
    const nowIdx = Math.max(0, (hourly.time || []).findIndex((t) => t.startsWith(prefix)));
    const nextRain = Math.max(0, ...(hourly.precipitation_probability || []).slice(nowIdx, nowIdx + 12));
    const maxUv = Number(daily.uv_index_max?.[0] || 0);

    const items = [];
    if (temp <= 10 || minToday <= 6) {
      items.push({ icon: "🧥", label: "Abrigo" });
    } else if (temp <= 18) {
      items.push({ icon: "🧥", label: "Chaqueta ligera" });
    } else {
      items.push({ icon: "👕", label: "Ropa fresca" });
    }

    if (temp <= 7 || minToday <= 4) {
      items.push({ icon: "🧣", label: "Bufanda" });
    }
    if (nextRain >= 40 || Number(current.precipitation || 0) > 0) {
      items.push({ icon: "☂️", label: "Paraguas" });
    }
    if (wind >= 26) {
      items.push({ icon: "🌬️", label: "Cortavientos" });
    }
    if (maxUv >= 4 && Boolean(current.is_day)) {
      items.push({ icon: "🕶️", label: "Gafas de sol" });
    }
    if (maxUv >= 5 && Boolean(current.is_day)) {
      items.push({ icon: "🧴", label: "Protector solar" });
    }

    return items.slice(0, 4);
  }

  function buildActivityWindows(weather) {
    const { current, hourly, daily } = weather;
    const times = hourly.time || [];
    const prefix = (current.time || "").slice(0, 13);
    const nowIdx = Math.max(0, times.findIndex((t) => t.startsWith(prefix)));
    const endIdx = Math.min(times.length, nowIdx + 24);

    // 1. Mejor ventana para deporte / paseo
    let bestSport = { score: 0, timeRange: "—", note: "Sin franja óptima" };
    for (let i = nowIdx; i < endIdx - 1; i++) {
      const hourNum = Number((times[i].split("T")[1] || "12").slice(0, 2));
      if (hourNum < 7 || hourNum > 22) continue;
      const t = Number(hourly.temperature_2m[i]);
      const r = Number(hourly.precipitation_probability?.[i] || 0);
      const w = Number(hourly.wind_speed_10m?.[i] || 0);
      let score = 10 - r * 0.1 - Math.max(0, w - 18) * 0.15 - Math.abs(t - 18) * 0.25;
      score = Math.max(1, Math.min(10, Math.round(score)));
      if (score > bestSport.score) {
        const h1 = (times[i].split("T")[1] || "").slice(0, 5);
        const h2 = (times[Math.min(i + 2, endIdx - 1)].split("T")[1] || "").slice(0, 5);
        bestSport = {
          score,
          timeRange: `${h1} – ${h2}`,
          note: r < 20 ? "Sin lluvia y viento suave" : `Lluvia ${r}% · Viento ${Math.round(w)} km/h`,
        };
      }
    }

    // 2. Tender la ropa fuera
    let dryRun = 0;
    let bestDryRun = 0;
    let bestDryStart = -1;
    let curStart = -1;
    for (let i = nowIdx; i < endIdx; i++) {
      const r = Number(hourly.precipitation_probability?.[i] || 0);
      const isDayHr = hourly.is_day ? Boolean(hourly.is_day[i]) : true;
      if (r < 20 && isDayHr) {
        if (dryRun === 0) curStart = i;
        dryRun++;
        if (dryRun > bestDryRun) {
          bestDryRun = dryRun;
          bestDryStart = curStart;
        }
      } else {
        dryRun = 0;
      }
    }
    const laundry =
      bestDryRun >= 3 && bestDryStart >= 0
        ? {
            badge: `${bestDryRun} h secas`,
            window: `Desde las ${(times[bestDryStart].split("T")[1] || "").slice(0, 5)}`,
            note: "Sin lluvia prevista en horas de luz",
          }
        : {
            badge: "Interior",
            window: "Secar dentro hoy",
            note: "Pocas horas secas o baja evaporación",
          };

    // 3. Hora dorada (Fotografía)
    const sunsetStr = daily.sunset?.[0] || "";
    let goldenWindow = "--:--";
    if (sunsetStr.includes("T")) {
      const sDate = new Date(sunsetStr);
      if (!Number.isNaN(sDate.getTime())) {
        const gStart = new Date(sDate.getTime() - 50 * 60000);
        const fmt = (d) =>
          `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
        goldenWindow = `${fmt(gStart)} – ${fmt(sDate)}`;
      }
    }
    const avgClouds = Number(current.cloud_cover || 0);
    const photoNote =
      avgClouds < 25
        ? "Cielo limpio, luz dorada nítida"
        : avgClouds <= 70
        ? "Nubes medias ideales para colores cálidos"
        : "Cielo muy cubierto, luz difusa";

    // 4. Cielo nocturno / Estrellas
    let nightCloudsSum = 0;
    let nightCount = 0;
    for (let i = nowIdx; i < endIdx; i++) {
      const hr = Number((times[i].split("T")[1] || "12").slice(0, 2));
      if (hr >= 21 || hr <= 4) {
        nightCloudsSum += Number(hourly.cloud_cover?.[i] ?? current.cloud_cover ?? 50);
        nightCount++;
      }
    }
    const nightClouds = nightCount > 0 ? Math.round(nightCloudsSum / nightCount) : 40;
    const moon = getMoonPhaseInfo(current.time);
    const stargaze = {
      badge: nightClouds <= 25 ? "Despejado" : nightClouds <= 60 ? "Parcial" : "Nublado",
      window: `${nightClouds}% nubes esta noche`,
      note: `${moon.emoji} ${moon.name} (${moon.illumination}%)`,
    };

    return {
      sport: bestSport,
      laundry,
      photo: { badge: "Atardecer", window: goldenWindow, note: photoNote },
      stars: stargaze,
    };
  }

  function computeComfortScore(weather) {
    const c = weather.current;
    const t = Number(c.temperature_2m || 15);
    const r = Number(weather.daily?.precipitation_probability_max?.[0] || 0);
    const w = Number(c.wind_speed_10m || 10);
    const clouds = Number(c.cloud_cover || 0);
    const raw = 100 - Math.abs(t - 21) * 2.5 - r * 0.45 - Math.max(0, w - 15) * 0.8 - clouds * 0.1;
    return Math.max(5, Math.min(99, Math.round(raw)));
  }

  function convertTemp(celsius, unit) {
    if (celsius === null || celsius === undefined || Number.isNaN(Number(celsius))) {
      return null;
    }
    const val = Number(celsius);
    return unit === "F" ? (val * 9) / 5 + 32 : val;
  }

  function formatTemp(celsius, unit, withSymbol = true) {
    const val = convertTemp(celsius, unit);
    if (val === null) return "--";
    const rounded = Math.round(val);
    return withSymbol ? `${rounded}°` : `${rounded}`;
  }

  function formatWind(kmh, unit) {
    if (kmh === null || kmh === undefined || Number.isNaN(Number(kmh))) return "--";
    if (unit === "F") {
      return `${Math.round(Number(kmh) * 0.621371)} mph`;
    }
    return `${Math.round(Number(kmh))} km/h`;
  }

  function compassDirection(degrees) {
    const dirs = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
    const idx = Math.round(((Number(degrees) % 360) / 45)) % 8;
    return dirs[idx];
  }

  function getUvInfo(uv) {
    const val = Number(uv) || 0;
    if (val < 3) return { label: "Bajo", pct: Math.min(100, (val / 11) * 100) };
    if (val < 6) return { label: "Moderado", pct: Math.min(100, (val / 11) * 100) };
    if (val < 8) return { label: "Alto", pct: Math.min(100, (val / 11) * 100) };
    if (val < 11) return { label: "Muy alto", pct: Math.min(100, (val / 11) * 100) };
    return { label: "Extremo", pct: 100 };
  }

  function getHumidityLabel(humidity) {
    const h = Number(humidity) || 0;
    if (h < 30) return "Seco";
    if (h <= 65) return "Confortable";
    return "Húmedo";
  }

  function getPressureLabel(hpa) {
    const p = Number(hpa) || 1013;
    if (p < 1005) return "Baja";
    if (p > 1020) return "Alta";
    return "Estable";
  }

  WeatherApp.service = {
    DEMO_CITIES,
    createCityId,
    searchCities,
    reverseGeocode,
    fetchWeather,
    fetchAirQuality,
    getAqiInfo,
    getMoonPhaseInfo,
    buildSmartSummary,
    computeYesterdayComparison,
    buildOutfitAdvice,
    buildActivityWindows,
    computeComfortScore,
    convertTemp,
    formatTemp,
    formatWind,
    compassDirection,
    getUvInfo,
    getHumidityLabel,
    getPressureLabel,
  };
})(window);
