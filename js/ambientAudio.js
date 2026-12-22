(function (global) {
  const WeatherApp = (global.WeatherApp = global.WeatherApp || {});

  let ctx = null;
  let masterGain = null;
  let activeNodes = [];
  let isPlaying = false;
  let currentMode = "sunny";
  let chimeTimer = null;

  // iPhone: con el interruptor de silencio puesto, Safari calla el Web Audio.
  // Pedimos sesión de "reproducción" (iOS 16.4+) y, para iOS antiguos,
  // arrancamos un <audio> silencioso en el mismo toque, que hace lo mismo.
  const SILENT_WAV = "data:audio/wav;base64,UklGRvQHAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YdAHAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==";
  let unlockEl = null;
  function unlockIOSAudio() {
    try {
      if (global.navigator && global.navigator.audioSession) {
        global.navigator.audioSession.type = "playback";
      }
    } catch (_e) {}
    try {
      if (!unlockEl) {
        unlockEl = new Audio(SILENT_WAV);
        unlockEl.setAttribute("playsinline", "");
        unlockEl.loop = true;
        unlockEl.volume = 0.01;
      }
      const p = unlockEl.play();
      if (p && p.catch) p.catch(() => {});
    } catch (_e) {}
  }

  function ensureContext() {
    const AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return null;
    unlockIOSAudio();
    if (!ctx) {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.0001;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function createNoiseBuffer(audioCtx, seconds = 2.5) {
    const bufferSize = Math.floor(audioCtx.sampleRate * seconds);
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // Ruido suave tipo marrón/rosa
      lastOut = (lastOut + 0.04 * white) / 1.04;
      data[i] = lastOut * 3.2;
    }
    return buffer;
  }

  function stopNodes() {
    clearInterval(chimeTimer);
    chimeTimer = null;
    activeNodes.forEach((node) => {
      try {
        if (typeof node.stop === "function") node.stop();
        if (typeof node.disconnect === "function") node.disconnect();
      } catch (_e) {
        // Ignorar nodos ya detenidos
      }
    });
    activeNodes = [];
  }

  function mapThemeToSoundMode(theme, windKmh = 0) {
    if (theme === "theme-rain" || theme === "theme-storm") return "rain";
    if (windKmh >= 24 || theme === "theme-cloudy" || theme === "theme-fog") return "wind";
    if (theme === "theme-clear-night") return "night";
    return "sunny";
  }

  function getModeLabel(mode) {
    switch (mode) {
      case "rain":
        return "Lluvia suave";
      case "wind":
        return "Brisa ambiental";
      case "night":
        return "Noche serena";
      default:
        return "Ambiente cálido";
    }
  }

  function buildScene(mode) {
    const audioCtx = ensureContext();
    if (!audioCtx) return;

    stopNodes();
    const noiseBuffer = createNoiseBuffer(audioCtx, 3);

    const src = audioCtx.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;

    const filter = audioCtx.createBiquadFilter();
    const lfo = audioCtx.createOscillator();
    const lfoGain = audioCtx.createGain();
    const sceneGain = audioCtx.createGain();

    if (mode === "rain") {
      filter.type = "bandpass";
      filter.frequency.value = 950;
      filter.Q.value = 0.65;
      lfo.frequency.value = 0.18;
      lfoGain.gain.value = 180;
      sceneGain.gain.value = 0.9;
    } else if (mode === "wind") {
      filter.type = "lowpass";
      filter.frequency.value = 380;
      filter.Q.value = 1.6;
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 160;
      sceneGain.gain.value = 0.85;
    } else if (mode === "night") {
      filter.type = "lowpass";
      filter.frequency.value = 260;
      filter.Q.value = 0.9;
      lfo.frequency.value = 0.08;
      lfoGain.gain.value = 60;
      sceneGain.gain.value = 0.5;
    } else {
      filter.type = "lowpass";
      filter.frequency.value = 420;
      filter.Q.value = 0.8;
      lfo.frequency.value = 0.1;
      lfoGain.gain.value = 90;
      sceneGain.gain.value = 0.55;
    }

    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    src.connect(filter);
    filter.connect(sceneGain);
    sceneGain.connect(masterGain);

    src.start();
    lfo.start();
    activeNodes.push(src, lfo, filter, lfoGain, sceneGain);

    // Notas armónicas muy suaves para día/noche
    if (mode === "night" || mode === "sunny") {
      const notes = mode === "night" ? [261.63, 329.63, 392.0, 523.25] : [293.66, 369.99, 440.0, 587.33];
      chimeTimer = setInterval(() => {
        if (!isPlaying || !ctx) return;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const freq = notes[Math.floor(Math.random() * notes.length)];
        osc.type = "sine";
        osc.frequency.value = freq;
        const now = ctx.currentTime;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.045, now + 0.6);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(now);
        osc.stop(now + 3.3);
      }, 3600);
    }
  }

  function start(theme, windKmh) {
    const audioCtx = ensureContext();
    if (!audioCtx) return false;
    currentMode = mapThemeToSoundMode(theme, windKmh);
    isPlaying = true;
    buildScene(currentMode);
    const now = audioCtx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
    masterGain.gain.linearRampToValueAtTime(0.22, now + 0.7);
    return true;
  }

  function stop() {
    isPlaying = false;
    if (unlockEl) {
      try { unlockEl.pause(); } catch (_e) {}
    }
    if (!ctx || !masterGain) {
      stopNodes();
      return;
    }
    const now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
    masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
    setTimeout(() => {
      if (!isPlaying) stopNodes();
    }, 400);
  }

  function updateTheme(theme, windKmh) {
    const nextMode = mapThemeToSoundMode(theme, windKmh);
    if (isPlaying && nextMode !== currentMode) {
      currentMode = nextMode;
      buildScene(currentMode);
    } else {
      currentMode = nextMode;
    }
  }

  function getState() {
    return {
      isPlaying,
      mode: currentMode,
      label: getModeLabel(currentMode),
    };
  }

  WeatherApp.audio = {
    start,
    stop,
    updateTheme,
    getState,
  };
})(window);
