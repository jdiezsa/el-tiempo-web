// Gato blanco del tiempo: se viste según el tiempo, pasea andando y reacciona al tocarlo.
(function (global) {
  const WeatherApp = (global.WeatherApp = global.WeatherApp || {});

  const OUT = "#aeb5c2"; // contorno suave
  const PINK = "#f5b5c3";

  function eye(cx, cy, rx, ry) {
    return `
      <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#5aa9e6" />
      <ellipse class="cat-pupil" cx="${cx}" cy="${cy + 0.5}" rx="${(rx * 0.62).toFixed(1)}" ry="${(ry * 0.68).toFixed(1)}" fill="#1f2a44" />
      <circle cx="${cx + rx * 0.35}" cy="${cy - ry * 0.4}" r="${(rx * 0.34).toFixed(1)}" fill="#fff" />
      <circle cx="${cx - rx * 0.3}" cy="${cy + ry * 0.35}" r="${(rx * 0.16).toFixed(1)}" fill="#fff" opacity="0.9" />`;
  }

  function umbrella(cx, top, handleBottom) {
    const l = cx - 31, r = cx + 31, b = top + 20;
    return `
    <g class="acc acc-rain">
      <path d="M${cx} ${b} L${cx} ${handleBottom}" stroke="#3f3f46" stroke-width="2.2" stroke-linecap="round" />
      <path d="M${l} ${b} C${l + 3} ${top - 2} ${r - 3} ${top - 2} ${r} ${b} Q${r - 8} ${b - 5} ${cx + 15.5} ${b} Q${cx + 8} ${b - 5} ${cx} ${b} Q${cx - 8} ${b - 5} ${cx - 15.5} ${b} Q${l + 8} ${b - 5} ${l} ${b} Z" fill="#dc2626" />
      <path d="M${cx} ${top + 3} Q${cx - 13} ${top + 7} ${cx - 15.5} ${b} M${cx} ${top + 3} Q${cx + 13} ${top + 7} ${cx + 15.5} ${b}" fill="none" stroke="#991b1b" stroke-width="1.4" />
      <path d="M${l + 9} ${top + 8} Q${l + 17} ${top + 3} ${cx - 5} ${top + 3}" fill="none" stroke="#fca5a5" stroke-width="1.5" stroke-linecap="round" opacity="0.75" />
      <line x1="${cx}" y1="${top + 3}" x2="${cx}" y2="${top - 2}" stroke="#3f3f46" stroke-width="2" stroke-linecap="round" />
    </g>`;
  }

  // Postura sentada, de frente
  const SIT = `
<svg class="cat-svg pose-sit" viewBox="0 0 130 120" aria-hidden="true" focusable="false">
  <path class="cat-tail" d="M72 106 C94 110 104 92 97 80 C93 72 99 64 106 67" fill="none" stroke="${OUT}" stroke-width="8.6" stroke-linecap="round" />
  <path class="cat-tail" d="M72 106 C94 110 104 92 97 80 C93 72 99 64 106 67" fill="none" stroke="#eef0f4" stroke-width="7" stroke-linecap="round" />
  <ellipse cx="38" cy="108" rx="9" ry="6.5" fill="#e3e6ec" stroke="${OUT}" stroke-width="0.7" />
  <ellipse cx="72" cy="108" rx="9" ry="6.5" fill="#e3e6ec" stroke="${OUT}" stroke-width="0.7" />
  <ellipse cx="55" cy="96" rx="21" ry="17" fill="#f1f3f7" stroke="${OUT}" stroke-width="0.8" />
  <ellipse cx="55" cy="99" rx="10" ry="10" fill="#ffffff" opacity="0.85" />
  <ellipse cx="48" cy="111" rx="6.5" ry="4.8" fill="#f7f8fa" stroke="${OUT}" stroke-width="0.7" />
  <ellipse cx="62" cy="111" rx="6.5" ry="4.8" fill="#f7f8fa" stroke="${OUT}" stroke-width="0.7" />

  <g class="cat-head">
    <polygon points="31,50 33,21 51,37" fill="#eceff4" stroke="${OUT}" stroke-width="0.8" stroke-linejoin="round" />
    <polygon points="35,44 36,28 46,38" fill="${PINK}" />
    <polygon points="79,50 77,21 59,37" fill="#eceff4" stroke="${OUT}" stroke-width="0.8" stroke-linejoin="round" />
    <polygon points="75,44 74,28 64,38" fill="${PINK}" />
    <ellipse cx="55" cy="58" rx="27" ry="24" fill="#f6f7fa" stroke="${OUT}" stroke-width="0.8" />
    <ellipse cx="46" cy="44" rx="10" ry="4.5" fill="#ffffff" opacity="0.95" />

    <g class="cat-eyes-open">
      ${eye(44.5, 60, 6, 7)}
      ${eye(65.5, 60, 6, 7)}
    </g>
    <g class="cat-eyes-closed" fill="none" stroke="#7c8494" stroke-width="1.7" stroke-linecap="round">
      <path d="M39 61 Q44.5 65.5 50 61" />
      <path d="M60 61 Q65.5 65.5 71 61" />
    </g>
    <ellipse cx="36" cy="70" rx="5" ry="3" fill="#f6a5b5" opacity="0.6" />
    <ellipse cx="74" cy="70" rx="5" ry="3" fill="#f6a5b5" opacity="0.6" />
    <path d="M52.8 67.2 Q55 66 57.2 67.2 Q56.4 69.4 55 70 Q53.6 69.4 52.8 67.2 Z" fill="#f08ca0" />
    <path d="M50 71.5 Q52.5 74.5 55 71.5 Q57.5 74.5 60 71.5" fill="none" stroke="#8a92a2" stroke-width="1.1" stroke-linecap="round" />
    <g stroke="#a3abb9" stroke-width="0.75" stroke-linecap="round">
      <line x1="31" y1="67" x2="20" y2="65" />
      <line x1="31" y1="70" x2="20" y2="71" />
      <line x1="79" y1="67" x2="90" y2="65" />
      <line x1="79" y1="70" x2="90" y2="71" />
    </g>
  </g>

  <g class="acc acc-scarf">
    <path class="scarf-fill" d="M35 79 Q55 90 75 79 L75 86 Q55 97 35 86 Z" />
    <path class="scarf-fill" d="M62 88 L66 105 L58 105 L56 90 Z" />
  </g>
  <g class="acc acc-sun">
    <line x1="37" y1="58" x2="29" y2="55" stroke="#050507" stroke-width="1.6" />
    <line x1="73" y1="58" x2="81" y2="55" stroke="#050507" stroke-width="1.6" />
    <rect x="36" y="53" width="17" height="13" rx="5" fill="#050507" />
    <rect x="57" y="53" width="17" height="13" rx="5" fill="#050507" />
    <path d="M53 58 Q55 56 57 58" fill="none" stroke="#050507" stroke-width="1.8" />
    <path d="M39 56 L44 56 M60 56 L65 56" stroke="#fff" stroke-width="1.2" opacity="0.55" stroke-linecap="round" />
  </g>
  <g class="acc acc-snow">
    <path d="M30 46 Q30 18 55 16 Q80 18 80 46 Z" fill="#dc2626" />
    <path d="M43 21 Q41 33 40 45 M55 17 L55 45 M67 21 Q69 33 70 45" stroke="#b91c1c" stroke-width="1.5" fill="none" />
    <rect x="28" y="41" width="54" height="8" rx="4" fill="#f8fafc" stroke="${OUT}" stroke-width="0.6" />
    <circle cx="55" cy="14" r="6" fill="#f8fafc" stroke="${OUT}" stroke-width="0.6" />
  </g>
  <g class="acc acc-night">
    <path d="M30 46 Q33 20 60 18 Q82 18 96 38 Q84 30 78 34 Q80 40 80 46 Z" fill="#1e3a8a" />
    <path d="M29 44 Q55 37 81 44 L81 49 Q55 42 29 49 Z" fill="#e0e7ff" />
    <circle cx="96" cy="39" r="4.5" fill="#fde68a" />
    <text class="cat-z cat-z1" x="98" y="24" font-size="11" font-weight="700" fill="#e2e8f0">z</text>
    <text class="cat-z cat-z2" x="108" y="13" font-size="8" font-weight="700" fill="#e2e8f0">z</text>
  </g>
  <g class="acc acc-rain">
    <path d="M70 92 Q80 94 88 91" fill="none" stroke="${OUT}" stroke-width="9.4" stroke-linecap="round" />
    <path d="M70 92 Q80 94 88 91" fill="none" stroke="#eef0f4" stroke-width="8" stroke-linecap="round" />
  </g>
  ${umbrella(96, 8, 96)}
  <g class="acc acc-rain">
    <ellipse cx="94" cy="90" rx="5.5" ry="5" fill="#f7f8fa" stroke="${OUT}" stroke-width="0.7" />
  </g>
</svg>`;

  // Postura andando, de lado (mira a la derecha)
  function leg(x, y1, y2, near) {
    return near
      ? `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${OUT}" stroke-width="9.4" stroke-linecap="round" />
         <line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="#f7f8fa" stroke-width="8" stroke-linecap="round" />`
      : `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="#d4d9e1" stroke-width="8" stroke-linecap="round" />`;
  }

  const WALK = `
<svg class="cat-svg pose-walk" viewBox="0 0 130 120" aria-hidden="true" focusable="false">
  <g class="walk-tail">
    <path d="M36 84 C22 80 16 62 27 50" fill="none" stroke="${OUT}" stroke-width="8.6" stroke-linecap="round" />
    <path d="M36 84 C22 80 16 62 27 50" fill="none" stroke="#eef0f4" stroke-width="7" stroke-linecap="round" />
  </g>
  <g class="leg leg-b" style="transform-origin: 42px 92px">${leg(42, 92, 110, false)}</g>
  <g class="leg leg-a" style="transform-origin: 74px 92px">${leg(74, 92, 110, false)}</g>
  <g class="walk-body">
    <ellipse cx="58" cy="88" rx="27" ry="15" fill="#f1f3f7" stroke="${OUT}" stroke-width="0.8" />
    <ellipse cx="52" cy="80" rx="14" ry="4" fill="#ffffff" opacity="0.9" />
  </g>
  <g class="leg leg-a" style="transform-origin: 47px 95px">${leg(47, 95, 112, true)}</g>
  <g class="leg leg-b" style="transform-origin: 79px 95px">${leg(79, 95, 112, true)}</g>

  <g class="walk-head">
    <g class="acc acc-scarf">
      <path class="scarf-fill" d="M68 70 L56 64 L53 72 L66 78 Z" />
    </g>
    <polygon points="69,50 70,25 85,39" fill="#e3e6ec" stroke="${OUT}" stroke-width="0.8" stroke-linejoin="round" />
    <polygon points="91,38 104,22 108,47" fill="#eceff4" stroke="${OUT}" stroke-width="0.8" stroke-linejoin="round" />
    <polygon points="95,39 103,28 105,44" fill="${PINK}" />
    <ellipse cx="88" cy="60" rx="24" ry="22" fill="#f6f7fa" stroke="${OUT}" stroke-width="0.8" />
    <ellipse cx="82" cy="46" rx="9" ry="4" fill="#ffffff" opacity="0.95" />
    ${eye(81, 60, 5, 6.2)}
    ${eye(99, 60, 4.4, 6)}
    <ellipse cx="74" cy="69" rx="4.5" ry="2.8" fill="#f6a5b5" opacity="0.6" />
    <ellipse cx="105" cy="69" rx="3.8" ry="2.6" fill="#f6a5b5" opacity="0.6" />
    <path d="M92.6 66.6 Q94.5 65.6 96.4 66.6 Q95.7 68.6 94.5 69.1 Q93.3 68.6 92.6 66.6 Z" fill="#f08ca0" />
    <path d="M90 70.5 Q92.2 73.2 94.5 70.5 Q96.8 73.2 99 70.5" fill="none" stroke="#8a92a2" stroke-width="1" stroke-linecap="round" />
    <g stroke="#a3abb9" stroke-width="0.7" stroke-linecap="round">
      <line x1="108" y1="66" x2="118" y2="63" />
      <line x1="108" y1="69" x2="118" y2="70" />
    </g>
    <g class="acc acc-scarf">
      <path class="scarf-fill" d="M66 74 Q80 86 98 79 L98 85 Q80 92 64 81 Z" />
    </g>
    <g class="acc acc-sun">
      <rect x="74" y="54" width="14" height="12" rx="4.5" fill="#050507" />
      <rect x="93" y="54" width="12" height="12" rx="4.5" fill="#050507" />
      <path d="M88 58 Q90.5 56 93 58" fill="none" stroke="#050507" stroke-width="1.8" />
      <line x1="74" y1="58" x2="66" y2="55" stroke="#050507" stroke-width="1.6" />
      <path d="M77 57 L81 57 M95 57 L99 57" stroke="#fff" stroke-width="1.1" opacity="0.55" stroke-linecap="round" />
    </g>
    <g class="acc acc-snow">
      <path d="M63 47 Q63 21 88 19 Q112 21 113 47 Z" fill="#dc2626" />
      <path d="M76 24 Q74 35 73 46 M88 20 L88 46 M100 24 Q102 35 103 46" stroke="#b91c1c" stroke-width="1.5" fill="none" />
      <rect x="61" y="42" width="54" height="8" rx="4" fill="#f8fafc" stroke="${OUT}" stroke-width="0.6" />
      <circle cx="88" cy="17" r="6" fill="#f8fafc" stroke="${OUT}" stroke-width="0.6" />
    </g>
  </g>
  ${umbrella(58, 2, 80)}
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
    button.insertAdjacentHTML("beforeend", `<span class="cat-jump"><span class="cat-flip">${SIT}${WALK}</span></span>`);
    const bubble = button.querySelector(".cat-bubble");
    const jumper = button.querySelector(".cat-jump");
    const flip = button.querySelector(".cat-flip");
    const sitSvg = button.querySelector(".pose-sit");
    const pupils = sitSvg.querySelectorAll(".cat-pupil");
    const track = button.parentElement;
    const reduceMotion = global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let theme = "theme-cloudy";
    let rainSoonMin = null;
    let look = "cloud";
    let bubbleTimer = null;
    let x = 0;
    let narration = "";
    let jokes = [];
    let taps = 0;

    function apply() {
      // La nieve manda; si no, cualquier lluvia en 2 horas saca el paraguas.
      const base = themeToLook(theme);
      look = base !== "snow" && rainSoonMin !== null ? "rain" : base;
      button.classList.remove("cat--sun", "cat--night", "cat--rain", "cat--snow", "cat--cloud");
      button.classList.add(`cat--${look}`);
    }

    function phrase() {
      // Primer toque (y cada dos): el resumen del día. Entre medias, una frase suelta.
      if (narration && taps++ % 2 === 0) return narration;
      if (jokes.length) return jokes[Math.floor(Math.random() * jokes.length)];
      if (look === "rain" && rainSoonMin > 0 && themeToLook(theme) !== "rain") {
        return `¡Miau! Lluvia en unos ${rainSoonMin} min. Coge paraguas.`;
      }
      const list = PHRASES[look === "rain" ? "rainNow" : look];
      return list[Math.floor(Math.random() * list.length)];
    }

    function hideBubble() {
      clearTimeout(bubbleTimer);
      bubble.classList.remove("show");
    }

    // Toque fuera del gato: se cierra el bocadillo
    document.addEventListener("click", (e) => {
      if (bubble.classList.contains("show") && !button.contains(e.target)) hideBubble();
    });

    button.addEventListener("click", () => {
      // Segundo toque con el bocadillo abierto: se cierra
      if (bubble.classList.contains("show")) {
        hideBubble();
        return;
      }
      bubble.textContent = phrase();
      bubble.classList.toggle("right", x > track.clientWidth / 2);
      bubble.classList.add("show");
      clearTimeout(bubbleTimer);
      bubbleTimer = setTimeout(hideBubble, bubble.textContent.length > 60 ? 8000 : 4000);
      if (!reduceMotion) {
        jumper.classList.remove("jump");
        void jumper.offsetWidth;
        jumper.classList.add("jump");
      }
    });

    // Los ojos siguen el dedo o el ratón (sentado)
    let frame = null;
    global.addEventListener("pointermove", (e) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        const r = sitSvg.getBoundingClientRect();
        if (!r.width) return;
        const dx = e.clientX - (r.left + r.width * 0.42);
        const dy = e.clientY - (r.top + r.height * 0.5);
        const dist = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, dist / 120) * 1.8;
        const t = `translate(${((dx / dist) * k).toFixed(2)} ${((dy / dist) * k).toFixed(2)})`;
        pupils.forEach((p) => p.setAttribute("transform", t));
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

    // Paseo: camina a otro punto, se para, se sienta y vuelve a empezar
    const SPEED = 32; // píxeles por segundo
    function walk() {
      const max = Math.max(0, track.clientWidth - button.offsetWidth);
      if (max > 0 && look !== "night" && !document.hidden) {
        const target = Math.round(Math.random() * max);
        const dist = Math.abs(target - x);
        if (dist > 30) {
          flip.classList.toggle("left", target < x);
          button.classList.add("walking");
          button.style.transition = `transform ${(dist / SPEED).toFixed(2)}s linear`;
          button.style.transform = `translateX(${target}px)`;
          x = target;
        }
      }
      setTimeout(walk, 6000 + Math.random() * 6000);
    }
    button.addEventListener("transitionend", (e) => {
      if (e.target === button) button.classList.remove("walking");
    });
    if (!reduceMotion) setTimeout(walk, 2000);

    apply();
    return {
      setTheme(t) { theme = t || theme; apply(); },
      setNarration(text) { narration = text || ""; },
      setJokes(list) { jokes = Array.isArray(list) ? list : []; },
      setRainSoon(min) { rainSoonMin = typeof min === "number" ? min : null; apply(); },
    };
  }

  WeatherApp.cat = { create };
})(window);
