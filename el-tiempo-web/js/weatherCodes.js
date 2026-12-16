(function (global) {
  const WeatherApp = (global.WeatherApp = global.WeatherApp || {});

  const WMO_MAP = {
    0: { label: "Cielo despejado", kind: "clear" },
    1: { label: "Mayormente despejado", kind: "partly-cloudy" },
    2: { label: "Parcialmente nublado", kind: "partly-cloudy" },
    3: { label: "Nublado", kind: "cloudy" },
    45: { label: "Niebla", kind: "fog" },
    48: { label: "Niebla con escarcha", kind: "fog" },
    51: { label: "Llovizna ligera", kind: "drizzle" },
    53: { label: "Llovizna moderada", kind: "drizzle" },
    55: { label: "Llovizna intensa", kind: "rain" },
    56: { label: "Llovizna helada ligera", kind: "sleet" },
    57: { label: "Llovizna helada densa", kind: "sleet" },
    61: { label: "Lluvia débil", kind: "rain" },
    63: { label: "Lluvia moderada", kind: "rain" },
    65: { label: "Lluvia fuerte", kind: "heavy-rain" },
    66: { label: "Lluvia helada ligera", kind: "sleet" },
    67: { label: "Lluvia helada fuerte", kind: "sleet" },
    71: { label: "Nevada débil", kind: "snow" },
    73: { label: "Nevada moderada", kind: "snow" },
    75: { label: "Nevada intensa", kind: "snow" },
    77: { label: "Granos de nieve", kind: "snow" },
    80: { label: "Chubascos débiles", kind: "rain" },
    81: { label: "Chubascos moderados", kind: "rain" },
    82: { label: "Chubascos fuertes", kind: "heavy-rain" },
    85: { label: "Chubascos de nieve débiles", kind: "snow" },
    86: { label: "Chubascos de nieve fuertes", kind: "snow" },
    95: { label: "Tormenta eléctrica", kind: "storm" },
    96: { label: "Tormenta con granizo débil", kind: "storm" },
    99: { label: "Tormenta con granizo fuerte", kind: "storm" },
  };

  function getWeatherMeta(code, isDay = true) {
    const entry = WMO_MAP[code] || { label: "Tiempo variable", kind: "partly-cloudy" };
    let theme = "theme-clear-day";

    switch (entry.kind) {
      case "clear":
        theme = isDay ? "theme-clear-day" : "theme-clear-night";
        break;
      case "partly-cloudy":
        theme = isDay ? "theme-clear-day" : "theme-clear-night";
        break;
      case "cloudy":
        theme = isDay ? "theme-cloudy" : "theme-clear-night";
        break;
      case "fog":
        theme = "theme-fog";
        break;
      case "drizzle":
      case "rain":
      case "heavy-rain":
      case "sleet":
        theme = "theme-rain";
        break;
      case "snow":
        theme = "theme-snow";
        break;
      case "storm":
        theme = "theme-storm";
        break;
      default:
        theme = isDay ? "theme-clear-day" : "theme-clear-night";
    }

    return {
      label: entry.label,
      kind: entry.kind,
      theme,
    };
  }

  function getWeatherIconSvg(code, isDay = true, size = 36) {
    const { kind } = getWeatherMeta(code, isDay);

    const sun = `
      <circle cx="24" cy="24" r="9" fill="#FBBF24"/>
      <g stroke="#FCD34D" stroke-width="2.6" stroke-linecap="round">
        <line x1="24" y1="6" x2="24" y2="10"/>
        <line x1="24" y1="38" x2="24" y2="42"/>
        <line x1="6" y1="24" x2="10" y2="24"/>
        <line x1="38" y1="24" x2="42" y2="24"/>
        <line x1="11.3" y1="11.3" x2="14.1" y2="14.1"/>
        <line x1="33.9" y1="33.9" x2="36.7" y2="36.7"/>
        <line x1="36.7" y1="11.3" x2="33.9" y2="14.1"/>
        <line x1="14.1" y1="33.9" x2="11.3" y2="36.7"/>
      </g>`;

    const moon = `
      <path d="M31 12.5A12.5 12.5 0 1 0 36.5 31 10.2 10.2 0 0 1 31 12.5Z" fill="#E2E8F0"/>
      <circle cx="35" cy="14" r="1.5" fill="#FDE68A"/>
      <circle cx="39" cy="20" r="1.1" fill="#FDE68A"/>`;

    const cloudShape = (fill = "#F1F5F9", yShift = 0) => `
      <path d="M15 ${35 + yShift}h20a7 7 0 0 0 .8-13.9A9.5 9.5 0 0 0 17.5 19 6.8 6.8 0 0 0 15 ${35 + yShift}Z" fill="${fill}"/>`;

    let inner = "";

    switch (kind) {
      case "clear":
        inner = isDay ? sun : moon;
        break;
      case "partly-cloudy":
        inner = isDay
          ? `<g transform="translate(-5,-5) scale(0.82)">${sun}</g>${cloudShape("#F8FAFC", 2)}`
          : `<g transform="translate(-4,-4) scale(0.84)">${moon}</g>${cloudShape("#E2E8F0", 2)}`;
        break;
      case "cloudy":
        inner = `${cloudShape("#CBD5E1", -4)}${cloudShape("#F8FAFC", 2)}`;
        break;
      case "fog":
        inner = `
          ${cloudShape("#E2E8F0", -4)}
          <g stroke="#CBD5E1" stroke-width="2.6" stroke-linecap="round">
            <line x1="10" y1="35" x2="38" y2="35"/>
            <line x1="14" y1="40" x2="34" y2="40"/>
          </g>`;
        break;
      case "drizzle":
      case "rain":
        inner = `
          ${cloudShape("#E2E8F0", -4)}
          <g stroke="#38BDF8" stroke-width="2.6" stroke-linecap="round">
            <line x1="17" y1="34" x2="15" y2="41"/>
            <line x1="25" y1="34" x2="23" y2="41"/>
            <line x1="33" y1="34" x2="31" y2="41"/>
          </g>`;
        break;
      case "heavy-rain":
        inner = `
          ${cloudShape("#CBD5E1", -4)}
          <g stroke="#0EA5E9" stroke-width="2.8" stroke-linecap="round">
            <line x1="15" y1="33" x2="12" y2="42"/>
            <line x1="22" y1="33" x2="19" y2="42"/>
            <line x1="29" y1="33" x2="26" y2="42"/>
            <line x1="36" y1="33" x2="33" y2="42"/>
          </g>`;
        break;
      case "snow":
      case "sleet":
        inner = `
          ${cloudShape("#E2E8F0", -4)}
          <g fill="#E0F2FE">
            <circle cx="17" cy="36" r="2.2"/>
            <circle cx="25" cy="39" r="2.2"/>
            <circle cx="33" cy="36" r="2.2"/>
          </g>`;
        break;
      case "storm":
        inner = `
          ${cloudShape("#94A3B8", -5)}
          <polygon points="25,29 19,38 24,38 21,45 31,34 26,34" fill="#FACC15"/>`;
        break;
      default:
        inner = cloudShape("#F8FAFC", 0);
    }

    return `<svg viewBox="0 0 48 48" width="${size}" height="${size}" fill="none" aria-hidden="true">${inner}</svg>`;
  }

  WeatherApp.codes = {
    getWeatherMeta,
    getWeatherIconSvg,
  };
})(window);
