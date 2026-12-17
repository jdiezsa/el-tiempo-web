// Gato blanco del tiempo: se viste según el tiempo y reacciona al tocarlo.
(function (global) {
  const WeatherApp = (global.WeatherApp = global.WeatherApp || {});

  const SVG = `
<svg class="cat-svg" viewBox="0 0 130 120" aria-hidden="true" focusable="false">
  <defs>
    <radialGradient id="catBodyGrad" cx="40%" cy="30%" r="75%">
      <stop offset="0%" stop-color="#ffffff" />
      <stop offset="60%" stop-color="#eef0f4" />
      <stop offset="100%" stop-color="#c7ccd6" />
    </radialGradient>
    <radialGradient id="catHeadGrad" cx="42%" cy="32%" r="70%">
      <stop offset="0%" stop-color="#ffffff" />
      <stop offset="55%" stop-color="#f1f3f7" />
      <stop offset="100%" stop-color="#cdd2dc" />
    </radialGradient>
  </defs>

  <path class="cat-tail" d="M76 102 C98 106 108 88 101 74 C97 66 103 57 110 60"
        fill="none" stroke="#e4e7ee" stroke-width="7" stroke-linecap="round" />

  <ellipse cx="55" cy="90" rx="25" ry="22" fill="url(#catBodyGrad)" stroke="#aeb5c2" stroke-width="0.8" />
  <ellipse cx="55" cy="95" rx="11" ry="12" fill="#ffffff" opacity="0.8" />
  <ellipse cx="42" cy="110" rx="9" ry="5" fill="#d9dde5" />
  <ellipse cx="68" cy="110" rx="9" ry="5" fill="#d9dde5" />
  <ellipse cx="49" cy="110" rx="6" ry="4.5" fill="#f7f8fa" stroke="#aeb5c2" stroke-width="0.6" />
  <ellipse cx="61" cy="110" rx="6" ry="4.5" fill="#f7f8fa" stroke="#aeb5c2" stroke-width="0.6" />

  <g class="cat-head">
    <polygon points="33,44 37,17 53,34" fill="#eceff4" stroke="#aeb5c2" stroke-width="0.8" stroke-linejoin="round" />
    <polygon points="37,38 39,25 47,34" fill="#f5b5c3" />
    <polygon points="77,44 73,17 57,34" fill="#eceff4" stroke="#aeb5c2" stroke-width="0.8" stroke-linejoin="round" />
    <polygon points="73,38 71,25 63,34" fill="#f5b5c3" />
    <ellipse cx="55" cy="52" rx="24" ry="20" fill="url(#catHeadGrad)" stroke="#aeb5c2" stroke-width="0.8" />
    <ellipse cx="47" cy="40" rx="10" ry="4.5" fill="#ffffff" opacity="0.9" />

    <g class="cat-eyes-open">
      <ellipse cx="46" cy="52" rx="5" ry="5.5" fill="#5aa9e6" />
      <ellipse cx="64" cy="52" rx="5" ry="5.5" fill="#5aa9e6" />
      <g class="cat-pupils">
        <ellipse cx="46" cy="52" rx="1.8" ry="4.2" fill="#060609" />
        <ellipse cx="64" cy="52" rx="1.8" ry="4.2" fill="#060609" />
      </g>
      <circle cx="47.6" cy="50" r="1" fill="#fff" opacity="0.85" />
      <circle cx="65.6" cy="50" r="1" fill="#fff" opacity="0.85" />
    </g>
    <g class="cat-eyes-closed" fill="none" stroke="#7c8494" stroke-width="1.6" stroke-linecap="round">
      <path d="M41 53 Q46 57 51 53" />
      <path d="M59 53 Q64 57 69 53" />
    </g>

    <path d="M52.5 59 L57.5 59 L55 62 Z" fill="#f08ca0" />
    <path d="M55 62 Q52.5 65 50 63 M55 62 Q57.5 65 60 63" fill="none" stroke="#8a92a2" stroke-width="1.1" stroke-linecap="round" />
    <g stroke="#9aa3b2" stroke-width="0.8" stroke-linecap="round">
      <line x1="44" y1="60" x2="25" y2="57" />
      <line x1="44" y1="62.5" x2="25" y2="64" />
      <line x1="66" y1="60" x2="85" y2="57" />
      <line x1="66" y1="62.5" x2="85" y2="64" />
    </g>
  </g>

  <!-- Bufanda: nubes, niebla y nieve -->
  <g class="acc acc-scarf">
    <path class="scarf-fill" d="M33 69 Q55 80 77 69 L77 76 Q55 87 33 76 Z" />
    <path class="scarf-fill" d="M61 78 L66 97 L58 97 L55 80 Z" />
    <path d="M58 97 L66 97" stroke="#00000055" stroke-width="2" stroke-dasharray="1.5 1.5" />
  </g>

  <!-- Gafas de sol -->
  <g class="acc acc-sun">
    <line x1="39" y1="50" x2="31" y2="47" stroke="#050507" stroke-width="1.6" />
    <line x1="71" y1="50" x2="79" y2="47" stroke="#050507" stroke-width="1.6" />
    <rect x="38" y="46.5" width="15" height="10.5" rx="4" fill="#050507" />
    <rect x="57" y="46.5" width="15" height="10.5" rx="4" fill="#050507" />
    <path d="M53 50.5 Q55 48.5 57 50.5" fill="none" stroke="#050507" stroke-width="1.8" />
    <path d="M41 49 L45 49 M60 49 L64 49" stroke="#ffffff" stroke-width="1.1" opacity="0.5" stroke-linecap="round" />
  </g>

  <!-- Gorro de lana: nieve -->
  <g class="acc acc-snow">
    <path d="M33 40 Q33 17 55 15 Q77 17 77 40 Z" fill="#dc2626" />
    <path d="M44 20 Q42 30 41 40 M55 16 L55 40 M66 20 Q68 30 69 40" stroke="#b91c1c" stroke-width="1.5" fill="none" />
    <rect x="31" y="36" width="48" height="7" rx="3.5" fill="#f8fafc" />
    <circle cx="55" cy="13" r="5.5" fill="#f8fafc" />
  </g>

  <!-- Gorro de dormir: noche -->
  <g class="acc acc-night">
    <path d="M32 40 Q36 18 60 16 Q80 16 94 34 Q82 26 76 30 Q78 36 78 40 Z" fill="#1e3a8a" />
    <path d="M31 38 Q55 32 79 38 L79 43 Q55 37 31 43 Z" fill="#e0e7ff" />
    <circle cx="94" cy="35" r="4" fill="#fde68a" />
    <text class="cat-z cat-z1" x="96" y="22" font-size="11" font-weight="700" fill="#cbd5e1">z</text>
    <text class="cat-z cat-z2" x="106" y="12" font-size="8" font-weight="700" fill="#cbd5e1">z</text>
  </g>

  <!-- Paraguas rojo: lluvia -->
  <g class="acc acc-rain">
    <path d="M76 84 Q84 86 89 84" fill="none" stroke="#e4e7ee" stroke-width="8" stroke-linecap="round" />
    <path d="M93 26 L93 92 Q93 99 86 99" fill="none" stroke="#3f3f46" stroke-width="2.2" stroke-linecap="round" />
    <path d="M62 28 C65 6 121 6 124 28 Q116 23 108.5 28 Q101 23 93 28 Q85 23 77.5 28 Q70 23 62 28 Z" fill="#dc2626" />
    <path d="M93 10 Q80 14 77.5 28 M93 10 Q106 14 108.5 28" fill="none" stroke="#991b1b" stroke-width="1.4" />
    <path d="M72 14 Q80 10 88 10" fill="none" stroke="#fca5a5" stroke-width="1.5" stroke-linecap="round" opacity="0.7" />
    <line x1="93" y1="10" x2="93" y2="5" stroke="#3f3f46" stroke-width="2" stroke-linecap="round" />
    <ellipse cx="90" cy="85" rx="5.5" ry="5" fill="#f7f8fa" stroke="#aeb5c2" stroke-width="0.6" />
  </g>
</svg>`;

  const PHRASES = {
    sun: ["¡Miau! Hace sol. Gafas puestas.", "¡Miau! Buen día para salir."],
    night: ["Zzz… Buenas noches.", "Zzz… Mañana más."],
    cloud: ["¡Miau! Nublado. Bufanda por si acaso.", "¡Miau! Cielo gris, sin drama."],
    snow: ["¡Miau! Nieva. Abrígate.", "¡Miau! Ojo, que resbala."],
    rainNow: ["¡Miau! Llueve. Paraguas a mano.", "¡Miau! Hoy no me mojo."],
  };

  function themeToLook(theme) {
    switch (theme) {
      case "theme-clear-day": return "sun";
      case "theme-clear-night": return "night";
      case "theme-rain":
      case "theme-storm": return "rain";
      case "theme-snow": return "snow";
      default: return "cloud";
    }
  }

  function create(button) {
    if (!button) return null;
    button.insertAdjacentHTML("beforeend", `<span class="cat-flip">${SVG}</span>`);
    const flip = button.querySelector(".cat-flip");
    const track = button.parentElement;
    const bubble = button.querySelector(".cat-bubble");
    const pupils = button.querySelector(".cat-pupils");
    const svg = button.querySelector(".cat-svg");
    const reduceMotion = global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let theme = "theme-cloudy";
    let rainSoonMin = null;
    let look = "cloud";
    let bubbleTimer = null;

    function apply() {
      // La nieve manda; si no, cualquier lluvia en 2 horas saca el paraguas.
      const base = themeToLook(theme);
      look = base !== "snow" && rainSoonMin !== null ? "rain" : base;
      button.classList.remove("cat--sun", "cat--night", "cat--rain", "cat--snow", "cat--cloud");
      button.classList.add(`cat--${look}`);
    }

    function phrase() {
      if (look === "rain" && rainSoonMin > 0 && themeToLook(theme) !== "rain") {
        return `¡Miau! Lluvia en unos ${rainSoonMin} min. Coge paraguas.`;
      }
      const list = PHRASES[look === "rain" ? "rainNow" : look];
      return list[Math.floor(Math.random() * list.length)];
    }

    button.addEventListener("click", () => {
      bubble.textContent = phrase();
      bubble.classList.toggle("right", x > track.clientWidth / 2);
      bubble.classList.add("show");
      clearTimeout(bubbleTimer);
      bubbleTimer = setTimeout(() => bubble.classList.remove("show"), 2800);
      if (!reduceMotion) {
        svg.classList.remove("jump");
        void svg.getBoundingClientRect();
        svg.classList.add("jump");
      }
    });

    // Los ojos siguen el dedo o el ratón
    let frame = null;
    global.addEventListener("pointermove", (e) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        const r = svg.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width * 0.42);
        const dy = e.clientY - (r.top + r.height * 0.43);
        const dist = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, dist / 120) * 1.8;
        pupils.setAttribute("transform", `translate(${((dx / dist) * k).toFixed(2)} ${((dy / dist) * k).toFixed(2)})`);
      });
    }, { passive: true });

    // Parpadeo
    if (!reduceMotion) {
      (function blink() {
        setTimeout(() => {
          button.classList.add("blink");
          setTimeout(() => { button.classList.remove("blink"); blink(); }, 160);
        }, 2500 + Math.random() * 3500);
      })();
    }

    // Paseo: cada pocos segundos camina hasta otro punto de su franja
    let x = 0;
    function walk() {
      const max = Math.max(0, track.clientWidth - button.offsetWidth);
      // Dormido (noche) se queda quieto
      if (max > 0 && look !== "night" && !document.hidden) {
        const target = Math.round(Math.random() * max);
        const dist = Math.abs(target - x);
        if (dist > 20) {
          flip.classList.toggle("left", target < x);
          button.classList.add("walking");
          button.style.transition = `transform ${(dist / 45).toFixed(2)}s linear`;
          button.style.transform = `translateX(${target}px)`;
          x = target;
        }
      }
      setTimeout(walk, 5000 + Math.random() * 5000);
    }
    button.addEventListener("transitionend", (e) => {
      if (e.target === button) button.classList.remove("walking");
    });
    if (!reduceMotion) setTimeout(walk, 2500);

    apply();
    return {
      setTheme(t) { theme = t || theme; apply(); },
      setRainSoon(min) { rainSoonMin = typeof min === "number" ? min : null; apply(); },
    };
  }

  WeatherApp.cat = { create };
})(window);
