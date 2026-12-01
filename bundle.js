(() => {
  var __defProp = Object.defineProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // src/render.js
  var render_exports = {};
  __export(render_exports, {
    hitButton: () => hitButton,
    init: () => init,
    render: () => render,
    resize: () => resize,
    screenToWorld: () => screenToWorld,
    setPointer: () => setPointer,
    setPointerDown: () => setPointerDown,
    setPromo: () => setPromo,
    worldToScreen: () => worldToScreen
  });

  // src/config.js
  var MAX_LEVEL = 15;
  var PLANETS = [
    { nameRu: "\u041C\u0435\u0442\u0435\u043E\u0440\u0438\u0442", nameEn: "Meteorite", radius: 8, colors: ["#7a6a5a", "#4a3e34"], accent: "#b09a88", type: "asteroid" },
    { nameRu: "\u0410\u0441\u0442\u0435\u0440\u043E\u0438\u0434", nameEn: "Asteroid", radius: 10, colors: ["#8f8f8f", "#5b5b5b"], accent: "#c7c7c7", type: "asteroid" },
    { nameRu: "\u041B\u0443\u043D\u0430", nameEn: "Moon", radius: 12, colors: ["#d6d6d6", "#8f8f8f"], accent: "#efefef", type: "moon" },
    { nameRu: "\u041C\u0435\u0440\u043A\u0443\u0440\u0438\u0439", nameEn: "Mercury", radius: 14.5, colors: ["#a89a8a", "#6e6150"], accent: "#c8b9a6", type: "rocky" },
    { nameRu: "\u041C\u0430\u0440\u0441", nameEn: "Mars", radius: 17, colors: ["#e0704a", "#9a3c22"], accent: "#f2a57f", type: "rocky" },
    { nameRu: "\u0412\u0435\u043D\u0435\u0440\u0430", nameEn: "Venus", radius: 20, colors: ["#ecd27c", "#c0963a"], accent: "#f7e7b0", type: "atmo" },
    { nameRu: "\u0417\u0435\u043C\u043B\u044F", nameEn: "Earth", radius: 23.5, colors: ["#4f96e0", "#22559b"], accent: "#7fd17f", type: "earth" },
    { nameRu: "\u041D\u0435\u043F\u0442\u0443\u043D", nameEn: "Neptune", radius: 27, colors: ["#5c7fe0", "#2b3f9b"], accent: "#9fb6f0", type: "ice" },
    { nameRu: "\u0423\u0440\u0430\u043D", nameEn: "Uranus", radius: 30.5, colors: ["#6fd8d8", "#3796a0"], accent: "#c0f0f0", type: "ice" },
    { nameRu: "\u0421\u0430\u0442\u0443\u0440\u043D", nameEn: "Saturn", radius: 34, colors: ["#ecd08a", "#c0964a"], accent: "#f7e7b0", type: "ringed" },
    { nameRu: "\u042E\u043F\u0438\u0442\u0435\u0440", nameEn: "Jupiter", radius: 37.5, colors: ["#d9a06a", "#a86a3e"], accent: "#f2c9a0", type: "gas" },
    { nameRu: "\u041A\u0440\u0430\u0441\u043D\u044B\u0439 \u043A\u0430\u0440\u043B\u0438\u043A", nameEn: "Red dwarf", radius: 41, colors: ["#ff7a4a", "#b03020"], accent: "#ffb07a", type: "redDwarf" },
    { nameRu: "\u0421\u043E\u043B\u043D\u0446\u0435", nameEn: "Sun", radius: 44.5, colors: ["#ffdf66", "#ff8c2e"], accent: "#fff3b0", type: "star" },
    { nameRu: "\u0413\u043E\u043B\u0443\u0431\u043E\u0439 \u0433\u0438\u0433\u0430\u043D\u0442", nameEn: "Blue giant", radius: 48, colors: ["#a0c8ff", "#2e5aa0"], accent: "#d0e8ff", type: "blueGiant" },
    { nameRu: "\u041F\u0443\u043B\u044C\u0441\u0430\u0440", nameEn: "Pulsar", radius: 51.5, colors: ["#b0e8ff", "#3a7aa0"], accent: "#e0f8ff", type: "neutron" },
    { nameRu: "\u0427\u0451\u0440\u043D\u0430\u044F \u0434\u044B\u0440\u0430", nameEn: "Black hole", radius: 55, colors: ["#2a0a10", "#000000"], accent: "#ff9a5a", type: "blackhole" }
  ];
  var radiusOf = (level) => PLANETS[Math.min(level, MAX_LEVEL)].radius;
  var WORLD = {
    width: 340,
    // внутренняя ширина стакана
    height: 620,
    // внутренняя высота стакана
    wall: 10,
    // толщина стенок (визуальная + коллизии)
    spawnY: -80,
    // Y-координата точки сброса (над стаканом)
    lossLineY: 60,
    // красная линия проигрыша (внутри стакана, сверху)
    lossTime: 2
    // секунд, сколько планета может держаться выше линии
  };
  var PHYSICS = {
    gravity: 1500,
    // px/s^2
    fixedDt: 1 / 120,
    // шаг sub-stepping
    maxDt: 0.05,
    // clamp dt
    solverIterations: 8,
    // итераций position-based солвера
    restitution: 0.12,
    // упругость при столкновении
    velocityDamping: 0.9985,
    // затухание скорости за шаг (вязкость)
    sleepEpsilon: 2,
    // порог скорости для "сна" (px/s)
    contactBias: 0
    // запас на проникновение
  };
  var SCORE_TABLE = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384, 32768, 65536];
  var BIG_BANG_SCORE = 2e5;
  var COMBO_WINDOW = 1.5;
  var GAME = {
    dropCooldown: 0.45,
    // минимальный интервал между сбросами, сек
    shakeFreeUses: 1,
    // бесплатных "встряхиваний" за раунд
    shakePower: 900,
    // сила импульса при встряхивании
    removeSmallMaxLevel: 1,
    // "убрать мелочь" удаляет уровни <= этого
    interstitialCooldown: 150
    // кулдаун межстраничной рекламы, сек (2.5 мин)
  };
  var COLORS = {
    bgTop: "#070a1a",
    bgBottom: "#101633",
    panel: "rgba(20, 26, 58, 0.82)",
    panelBorder: "rgba(120, 140, 220, 0.35)",
    text: "#eef1ff",
    textDim: "#9aa4d0",
    accent: "#ffd95a",
    danger: "#ff4d5e",
    glass: "rgba(140, 170, 240, 0.16)",
    glassEdge: "#5f7bd6",
    aim: "#7fd0ff"
  };
  var clamp = (v, min, max) => v < min ? min : v > max ? max : v;
  function scoreForNewLevel(newLevel) {
    var _a;
    if (newLevel > MAX_LEVEL) return BIG_BANG_SCORE;
    return (_a = SCORE_TABLE[newLevel]) != null ? _a : BIG_BANG_SCORE;
  }

  // src/config/levels.js
  var LEVELS = [
    {
      id: 1,
      nameRu: "\u041E\u0440\u0431\u0438\u0442\u0430 \u0417\u0435\u043C\u043B\u0438",
      nameEn: "Earth Orbit",
      threshold: 0,
      theme: "earth",
      bg: { top: "#070a1a", bottom: "#0e1c3a", nebula: ["#12294f", "#0a1c3a", "#1b3a6e"], accent: "#4a90d9", stars: "#cfe0ff" }
    },
    {
      id: 2,
      nameRu: "\u041F\u043E\u044F\u0441 \u0430\u0441\u0442\u0435\u0440\u043E\u0438\u0434\u043E\u0432",
      nameEn: "Asteroid Belt",
      threshold: 150,
      theme: "asteroids",
      bg: { top: "#150e24", bottom: "#2a1630", nebula: ["#3a2058", "#24123a", "#4a2a6e"], accent: "#b07ad9", stars: "#e8d5ff" }
    },
    {
      id: 3,
      nameRu: "\u041B\u0435\u0434\u044F\u043D\u0430\u044F \u0442\u0443\u043C\u0430\u043D\u043D\u043E\u0441\u0442\u044C",
      nameEn: "Icy Nebula",
      threshold: 350,
      theme: "ice",
      bg: { top: "#04121e", bottom: "#0a2436", nebula: ["#0c3a56", "#082a44", "#146a86"], accent: "#5fd8ff", stars: "#c8f2ff" }
    },
    {
      id: 4,
      nameRu: "\u041F\u0443\u043B\u044C\u0441\u0430\u0440",
      nameEn: "Pulsar",
      threshold: 600,
      theme: "pulsar",
      bg: { top: "#0e0818", bottom: "#241040", nebula: ["#3a1450", "#260e38", "#5a1a78"], accent: "#e06aff", stars: "#f0d0ff" }
    },
    {
      id: 5,
      nameRu: "\u041A\u043E\u043B\u044C\u0446\u043E \u0421\u0430\u0442\u0443\u0440\u043D\u0430",
      nameEn: "Rings of Saturn",
      threshold: 900,
      theme: "ring",
      bg: { top: "#100c06", bottom: "#241a08", nebula: ["#3a2a10", "#241c08", "#5a4216"], accent: "#ffd96a", stars: "#ffe9b8" }
    },
    {
      id: 6,
      nameRu: "\u0414\u0432\u043E\u0439\u043D\u0430\u044F \u0437\u0432\u0435\u0437\u0434\u0430",
      nameEn: "Binary Star",
      threshold: 1250,
      theme: "binary",
      bg: { top: "#160804", bottom: "#301208", nebula: ["#5a1a0a", "#3a1008", "#8a2a10"], accent: "#ff9a5a", stars: "#ffd9c0" }
    },
    {
      id: 7,
      nameRu: "\u0413\u043E\u0440\u0438\u0437\u043E\u043D\u0442 \u0441\u043E\u0431\u044B\u0442\u0438\u0439",
      nameEn: "Event Horizon",
      threshold: 1650,
      theme: "blackhole",
      bg: { top: "#0a0204", bottom: "#1a060c", nebula: ["#3a0a16", "#260610", "#5a1020"], accent: "#ff5a6a", stars: "#ffc0c8" }
    },
    {
      id: 8,
      nameRu: "\u041A\u0440\u0430\u0439 \u0412\u0441\u0435\u043B\u0435\u043D\u043D\u043E\u0439",
      nameEn: "Edge of Universe",
      threshold: 2100,
      theme: "void",
      bg: { top: "#060410", bottom: "#120a28", nebula: ["#241040", "#160828", "#3a1860"], accent: "#9a6aff", stars: "#d0c0ff" }
    },
    {
      id: 9,
      nameRu: "\u041A\u0432\u0430\u043D\u0442\u043E\u0432\u043E\u0435 \u044F\u0434\u0440\u043E",
      nameEn: "Quantum Core",
      threshold: 2600,
      theme: "quantum",
      bg: { top: "#001210", bottom: "#042a28", nebula: ["#083a3a", "#062a2a", "#126a5a"], accent: "#4affd0", stars: "#c0fff0" }
    }
  ];
  function levelIndexForScore(score) {
    let idx = 0;
    for (let i = 0; i < LEVELS.length; i++) {
      if (score >= LEVELS[i].threshold) idx = i;
    }
    return idx;
  }
  function nextThreshold(score) {
    const idx = levelIndexForScore(score);
    if (idx + 1 < LEVELS.length) return LEVELS[idx + 1].threshold;
    return null;
  }
  function levelName(level, lang2) {
    return lang2 === "en" ? level.nameEn : level.nameRu;
  }
  function hexToRgb(hex) {
    const h = hex.replace("#", "");
    const n = parseInt(h, 16);
    return { r: n >> 16 & 255, g: n >> 8 & 255, b: n & 255 };
  }
  function lerpColor(a, b, t2) {
    const ca = hexToRgb(a);
    const cb = hexToRgb(b);
    const r = Math.round(ca.r + (cb.r - ca.r) * t2);
    const g = Math.round(ca.g + (cb.g - ca.g) * t2);
    const bl = Math.round(ca.b + (cb.b - ca.b) * t2);
    return "rgb(" + r + "," + g + "," + bl + ")";
  }

  // src/config/difficulty.js
  var EVENT_NAMES = {
    solarWind: { ru: "\u0421\u043E\u043B\u043D\u0435\u0447\u043D\u044B\u0439 \u0432\u0435\u0442\u0435\u0440", en: "Solar wind" },
    gravityAnomaly: { ru: "\u0413\u0440\u0430\u0432\u0438\u0442\u0430\u0446\u0438\u043E\u043D\u043D\u0430\u044F \u0430\u043D\u043E\u043C\u0430\u043B\u0438\u044F", en: "Gravity anomaly" },
    meteorTremor: { ru: "\u041C\u0435\u0442\u0435\u043E\u0440\u0438\u0442\u043D\u0430\u044F \u0434\u0440\u043E\u0436\u044C", en: "Meteor tremor" },
    fastRhythm: { ru: "\u0423\u0441\u043A\u043E\u0440\u0435\u043D\u043D\u044B\u0439 \u0440\u0438\u0442\u043C", en: "Fast rhythm" }
  };
  var LEVEL_DIFFICULTY = [
    { gravity: 1, restitution: 0.12, spawnMax: 4, event: null, eventInterval: [22, 30] },
    { gravity: 1.04, restitution: 0.13, spawnMax: 4, event: "solarWind", eventInterval: [20, 28] },
    { gravity: 1.08, restitution: 0.13, spawnMax: 5, event: "solarWind", eventInterval: [18, 26] },
    { gravity: 1.12, restitution: 0.14, spawnMax: 5, event: "gravityAnomaly", eventInterval: [16, 24] },
    { gravity: 1.16, restitution: 0.14, spawnMax: 5, event: "gravityAnomaly", eventInterval: [15, 22] },
    { gravity: 1.2, restitution: 0.15, spawnMax: 5, event: "meteorTremor", eventInterval: [14, 20] },
    { gravity: 1.24, restitution: 0.15, spawnMax: 5, event: "meteorTremor", eventInterval: [13, 19] },
    { gravity: 1.28, restitution: 0.16, spawnMax: 5, event: "fastRhythm", eventInterval: [12, 18] },
    { gravity: 1.32, restitution: 0.16, spawnMax: 6, event: "fastRhythm", eventInterval: [10, 16] }
  ];
  var EVENT_PARAMS = {
    solarWind: { windX: 90, duration: 5, warn: 2.5 },
    gravityAnomaly: { gravityMult: 1.45, duration: 5, warn: 2.5 },
    meteorTremor: { power: 40, duration: 5, warn: 2.5 },
    fastRhythm: { comboBonus: 2, duration: 7, warn: 2.5 }
  };
  var DIFFICULTY_MODES = {
    classic: { id: "classic", nameRu: "\u041A\u043B\u0430\u0441\u0441\u0438\u043A\u0430", nameEn: "Classic", scoreMult: 1, gravityExtra: 0, eventAggro: 1 },
    hardcore: { id: "hardcore", nameRu: "\u0425\u0430\u0440\u0434\u043A\u043E\u0440", nameEn: "Hardcore", scoreMult: 1.5, gravityExtra: 0.08, eventAggro: 0.65 }
  };
  function spawnWeights(max) {
    const w = [];
    for (let i = 0; i <= max; i++) w.push(max - i + 1);
    return w;
  }
  function eventName(type, lang2) {
    const e = EVENT_NAMES[type];
    if (!e) return "";
    return lang2 === "en" ? e.en : e.ru;
  }
  function difficultyFor(idx) {
    return LEVEL_DIFFICULTY[Math.min(Math.max(idx, 0), LEVEL_DIFFICULTY.length - 1)];
  }

  // src/config/features.js
  var FEVER = {
    meterMax: 100,
    // шкала заполнения
    gainPerMerge: 12,
    // прирост за слияние
    decayPerSec: 8,
    // затухание вне fever
    duration: 8,
    // длительность fever, сек
    scoreMult: 2,
    // множитель очков во время fever
    triggerCombo: 3
    // комбо, с которого fever-прирост усиливается
  };
  var SPECIAL = {
    jokerChance: 0.06,
    // шанс появления кометы-джокера в очереди
    blackHoleChance: 0.04,
    // шанс появления мини-чёрной дыры
    jokerType: "joker",
    blackHoleType: "blackhole",
    blackHoleRadius: 14,
    // визуальный радиус чёрной дыры
    blackHolePull: 160,
    // радиус притяжения
    blackHoleAbsorbLevel: 2,
    // поглощает планеты <= этого уровня
    blackHoleLife: 8,
    // время жизни, сек
    blackHoleScore: 5
    // очки за поглощённую планету
  };
  var QUESTS = [
    { id: "combo4", ru: "\u041A\u043E\u043C\u0431\u043E x4", en: "Combo x4", target: 4, metric: "combo" },
    { id: "level3", ru: "\u0414\u043E\u0439\u0442\u0438 \u0434\u043E \u0443\u0440\u043E\u0432\u043D\u044F 3", en: "Reach level 3", target: 3, metric: "level" },
    { id: "gasGiant", ru: "\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u0433\u0430\u0437\u043E\u0432\u044B\u0439 \u0433\u0438\u0433\u0430\u043D\u0442", en: "Create a gas giant", target: 9, metric: "planet" },
    { id: "score600", ru: "\u041D\u0430\u0431\u0440\u0430\u0442\u044C 600 \u043E\u0447\u043A\u043E\u0432", en: "Score 600", target: 600, metric: "score" },
    { id: "combo6", ru: "\u041A\u043E\u043C\u0431\u043E x6", en: "Combo x6", target: 6, metric: "combo" }
  ];
  var QUEST_COUNT = 3;
  var QUEST_REWARD_FREE_SHAKES = 1;

  // src/particles.js
  var dots = [];
  var rings = [];
  var sparks = [];
  var floaters = [];
  var rand = (a, b) => a + Math.random() * (b - a);
  function burst(x, y, color, count = 14, speed = 220) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(speed * 0.3, speed);
      dots.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0,
        maxLife: rand(0.35, 0.8),
        size: rand(2, 5),
        color,
        drag: 3.5
      });
    }
  }
  function ring(x, y, color, r0 = 6, r1 = 70, width = 3, life = 0.45) {
    rings.push({ x, y, life: 0, maxLife: life, r0, r1, color, width });
  }
  function floatText(x, y, text2, color = "#ffffff", size = 20, vy = -60) {
    floaters.push({ x, y, text: text2, life: 0, maxLife: 1.1, color, size, vy });
  }
  function update(dt) {
    for (let i = dots.length - 1; i >= 0; i--) {
      const p = dots[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        dots.splice(i, 1);
        continue;
      }
      const drag = 1 - Math.min(1, p.drag * dt);
      p.vx *= drag;
      p.vy *= drag;
      p.vy += 300 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      const p = rings[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        rings.splice(i, 1);
        continue;
      }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        sparks.splice(i, 1);
        continue;
      }
      p.vx *= 1 - 4 * dt;
      p.vy *= 1 - 4 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = floaters.length - 1; i >= 0; i--) {
      const p = floaters[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        floaters.splice(i, 1);
        continue;
      }
      p.y += p.vy * dt;
      p.vy *= 1 - 0.6 * dt;
    }
  }
  function clear() {
    dots.length = 0;
    rings.length = 0;
    sparks.length = 0;
    floaters.length = 0;
  }

  // src/i18n.js
  var RU = {
    title: "Planet Drop Merge",
    tagline: "\u0421\u0431\u0440\u0430\u0441\u044B\u0432\u0430\u0439 \u043F\u043B\u0430\u043D\u0435\u0442\u044B \u0438 \u0441\u043E\u0431\u0438\u0440\u0430\u0439 \u0427\u0451\u0440\u043D\u0443\u044E \u0434\u044B\u0440\u0443!",
    play: "\u0418\u0433\u0440\u0430\u0442\u044C",
    restart: "\u0417\u0430\u043D\u043E\u0432\u043E",
    resume: "\u041F\u0440\u043E\u0434\u043E\u043B\u0436\u0438\u0442\u044C",
    score: "\u0421\u0447\u0451\u0442",
    best: "\u0420\u0435\u043A\u043E\u0440\u0434",
    newBest: "\u041D\u043E\u0432\u044B\u0439 \u0440\u0435\u043A\u043E\u0440\u0434!",
    gameOver: "\u0418\u0433\u0440\u0430 \u043E\u043A\u043E\u043D\u0447\u0435\u043D\u0430",
    next: "\u0414\u0430\u043B\u0435\u0435",
    chain: "\u0426\u0435\u043F\u043E\u0447\u043A\u0430 \u044D\u0432\u043E\u043B\u044E\u0446\u0438\u0438",
    bonusShake: "\u0412\u0441\u0442\u0440\u044F\u0445\u043D\u0443\u0442\u044C",
    bonusRemoveSmall: "\u0423\u0431\u0440\u0430\u0442\u044C \u043C\u0435\u043B\u043E\u0447\u044C",
    free: "\u0411\u0435\u0441\u043F\u043B\u0430\u0442\u043D\u043E",
    ad: "\u0420\u0435\u043A\u043B\u0430\u043C\u0430",
    combo: "COMBO x{n}",
    goal: "\u0421\u043E\u0431\u0435\u0440\u0438\u0442\u0435 \u0427\u0451\u0440\u043D\u0443\u044E \u0434\u044B\u0440\u0443!",
    loading: "\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430\u2026",
    danger: "\u041E\u043F\u0430\u0441\u043D\u043E!",
    soundOn: "\u0417\u0432\u0443\u043A: \u0432\u043A\u043B",
    soundOff: "\u0417\u0432\u0443\u043A: \u0432\u044B\u043A\u043B",
    pause: "\u041F\u0430\u0443\u0437\u0430",
    paused: "\u041F\u0430\u0443\u0437\u0430",
    mainMenu: "\u0412 \u0433\u043B\u0430\u0432\u043D\u043E\u0435 \u043C\u0435\u043D\u044E",
    sound: "\u0417\u0432\u0443\u043A",
    language: "\u042F\u0437\u044B\u043A",
    levelLabel: "\u0423\u0440\u043E\u0432\u0435\u043D\u044C",
    nextLevel: "\u0414\u043E \u0443\u0440\u043E\u0432\u043D\u044F",
    levelUp: "\u0423\u0420\u041E\u0412\u0415\u041D\u042C {n}",
    eventIncoming: "{name} \u043F\u0440\u0438\u0431\u043B\u0438\u0436\u0430\u0435\u0442\u0441\u044F!",
    modifier: "{name}",
    fever: "FEVER!",
    questDone: "\u0417\u0430\u0434\u0430\u043D\u0438\u0435 \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u043E!",
    reward: "+1 \u0431\u043E\u043D\u0443\u0441",
    joker: "\u041A\u043E\u043C\u0435\u0442\u0430-\u0434\u0436\u043E\u043A\u0435\u0440",
    blackHole: "\u041C\u0438\u043D\u0438-\u0447\u0451\u0440\u043D\u0430\u044F \u0434\u044B\u0440\u0430",
    quests: "\u0417\u0430\u0434\u0430\u043D\u0438\u044F",
    difficulty: "\u0421\u043B\u043E\u0436\u043D\u043E\u0441\u0442\u044C",
    newPlanet: "\u041E\u0442\u043A\u0440\u044B\u0442\u0430 \u043D\u043E\u0432\u0430\u044F \u043F\u043B\u0430\u043D\u0435\u0442\u0430"
  };
  var EN = {
    title: "Planet Drop Merge",
    tagline: "Drop planets and build a black hole!",
    play: "Play",
    restart: "Restart",
    resume: "Resume",
    score: "Score",
    best: "Best",
    newBest: "New best!",
    gameOver: "Game Over",
    next: "Next",
    chain: "Evolution chain",
    bonusShake: "Shake",
    bonusRemoveSmall: "Remove small",
    free: "Free",
    ad: "Ad",
    combo: "COMBO x{n}",
    goal: "Build the black hole!",
    loading: "Loading\u2026",
    danger: "Danger!",
    soundOn: "Sound: on",
    soundOff: "Sound: off",
    pause: "Pause",
    paused: "Paused",
    mainMenu: "Main menu",
    sound: "Sound",
    language: "Language",
    levelLabel: "Level",
    nextLevel: "To level",
    levelUp: "LEVEL {n}",
    eventIncoming: "{name} incoming!",
    modifier: "{name}",
    fever: "FEVER!",
    questDone: "Quest complete!",
    reward: "+1 bonus",
    joker: "Comet joker",
    blackHole: "Mini black hole",
    quests: "Quests",
    difficulty: "Difficulty",
    newPlanet: "New planet unlocked"
  };
  var lang = "ru";
  function setLang(l) {
    const code = (l || "").toLowerCase().slice(0, 2);
    lang = ["ru", "be", "kk", "uk"].includes(code) ? "ru" : "en";
  }
  function getLang() {
    return lang;
  }
  function t(key, params) {
    var _a, _b, _c;
    const dict = lang === "en" ? EN : RU;
    let s = (_c = (_b = (_a = dict[key]) != null ? _a : EN[key]) != null ? _b : RU[key]) != null ? _c : key;
    if (params) {
      for (const k of Object.keys(params)) {
        s = s.split("{" + k + "}").join(params[k]);
      }
    }
    return s;
  }

  // src/physics.js
  var MERGE_EPS = 0.6;
  var MAX_CASCADE = 6;
  var MAX_VELOCITY = 3200;
  var nextId = 1;
  function createWorld(handlers = {}) {
    const world = {
      planets: [],
      time: 0,
      lossTimer: 0,
      danger: false,
      gameOver: false,
      gravityScale: 1,
      // множитель гравитации (уровень/события)
      windX: 0,
      // горизонтальная сила "солнечного ветра"
      wallFlash: 0,
      // таймер подсветки стакана при ударе о стенку/дно
      restitution: PHYSICS.restitution,
      // упругость (зависит от уровня/режима)
      tremorPower: 0,
      // микровибрация при "метеоритной дрожи"
      handlers
      // { onMerge, onSupernova, onJoker, onAbsorb, onGameOver }
    };
    const halfW = WORLD.width / 2;
    function newPlanet(level, x, y) {
      return {
        id: nextId++,
        level,
        r: radiusOf(level),
        x,
        y,
        vx: 0,
        vy: 0,
        isMerging: false,
        landed: false,
        born: world.time,
        special: null
        // null | 'joker' | 'blackhole'
      };
    }
    world.spawn = function(level, x) {
      const p = newPlanet(level, clamp(x, -halfW + radiusOf(level), halfW - radiusOf(level)), WORLD.spawnY);
      world.planets.push(p);
      return p;
    };
    world.spawnSpecial = function(type, x) {
      const r = type === "blackhole" ? SPECIAL.blackHoleRadius : 14;
      const p = {
        id: nextId++,
        level: 0,
        r,
        x: clamp(x, -halfW + r, halfW - r),
        y: WORLD.spawnY,
        vx: 0,
        vy: 0,
        isMerging: false,
        landed: false,
        born: world.time,
        special: type
      };
      world.planets.push(p);
      return p;
    };
    function integrate(p, h) {
      p.vy += PHYSICS.gravity * world.gravityScale * h;
      p.vx += world.windX * h;
      if (world.tremorPower > 0) p.vx += (Math.random() * 2 - 1) * world.tremorPower * h;
      const d = Math.pow(PHYSICS.velocityDamping, h * 120);
      p.vx *= d;
      p.vy *= d;
      const sp = Math.hypot(p.vx, p.vy);
      if (sp > MAX_VELOCITY) {
        p.vx = p.vx / sp * MAX_VELOCITY;
        p.vy = p.vy / sp * MAX_VELOCITY;
      }
      p.x += p.vx * h;
      p.y += p.vy * h;
    }
    function massOf(p) {
      let m = p.r * p.r;
      if (p.special === "blackhole") m *= 25;
      return m;
    }
    function collidePair(a, b) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = a.r + b.r;
      if (dist >= minDist || dist === 0) return;
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = minDist - dist;
      const ma = massOf(a);
      const mb = massOf(b);
      const total = ma + mb;
      const ca = mb / total * overlap;
      const cb = ma / total * overlap;
      a.x -= nx * ca;
      a.y -= ny * ca;
      b.x += nx * cb;
      b.y += ny * cb;
      const rvx = b.vx - a.vx;
      const rvy = b.vy - a.vy;
      const velAlongNormal = rvx * nx + rvy * ny;
      if (velAlongNormal < 0) {
        const e = world.restitution;
        const j = -(1 + e) * velAlongNormal / (1 / ma + 1 / mb);
        const ix = j * nx;
        const iy = j * ny;
        a.vx -= ix / ma;
        a.vy -= iy / ma;
        b.vx += ix / mb;
        b.vy += iy / mb;
      }
      a.landed = true;
      b.landed = true;
    }
    function collideWalls(p) {
      const topY = WORLD.spawnY - 40;
      if (p.x - p.r < -halfW) {
        p.x = -halfW + p.r;
        if (p.vx < 0) {
          p.vx = -p.vx * PHYSICS.restitution;
          if (Math.abs(p.vx) > 120) world.wallFlash = 0.18;
        }
      } else if (p.x + p.r > halfW) {
        p.x = halfW - p.r;
        if (p.vx > 0) {
          p.vx = -p.vx * PHYSICS.restitution;
          if (Math.abs(p.vx) > 120) world.wallFlash = 0.18;
        }
      }
      if (p.y + p.r > WORLD.height) {
        p.y = WORLD.height - p.r;
        if (p.vy > 0) {
          if (Math.abs(p.vy) > 140) world.wallFlash = Math.min(0.4, 0.12 + Math.abs(p.vy) / 1600);
          p.vy = -p.vy * PHYSICS.restitution;
        }
        p.landed = true;
      }
      if (p.y - p.r < topY) {
        p.y = topY + p.r;
        if (p.vy < 0) p.vy = -p.vy * PHYSICS.restitution;
      }
    }
    function mergeSweep() {
      const planets = world.planets;
      const merges = [];
      for (let i = 0; i < planets.length; i++) {
        const a = planets[i];
        if (a.isMerging) continue;
        for (let j = i + 1; j < planets.length; j++) {
          const b = planets[j];
          if (b.isMerging) continue;
          if (a.level !== b.level) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          if (dist > a.r + b.r + MERGE_EPS) continue;
          a.isMerging = true;
          b.isMerging = true;
          merges.push([a, b]);
        }
      }
      for (const [a, b] of merges) {
        if (a.level >= MAX_LEVEL) {
          removePlanet(a);
          removePlanet(b);
          if (world.handlers.onSupernova) world.handlers.onSupernova((a.x + b.x) / 2, (a.y + b.y) / 2);
          continue;
        }
        const nl = a.level + 1;
        const ma = a.r * a.r;
        const mb = b.r * b.r;
        const total = ma + mb;
        const mx = (a.x * ma + b.x * mb) / total;
        const my = (a.y * ma + b.y * mb) / total;
        const mvy = (a.vy * ma + b.vy * mb) / total;
        removePlanet(a);
        removePlanet(b);
        const np = newPlanet(nl, mx, my);
        np.vy = mvy;
        np.landed = true;
        world.planets.push(np);
        if (world.handlers.onMerge) world.handlers.onMerge(nl, mx, my);
      }
      return merges.length;
    }
    function removePlanet(p) {
      const idx = world.planets.indexOf(p);
      if (idx >= 0) world.planets.splice(idx, 1);
    }
    function blackHoleStep(h) {
      const absorbed = /* @__PURE__ */ new Set();
      for (const bh of world.planets) {
        if (bh.special !== "blackhole") continue;
        for (const p of world.planets) {
          if (p === bh || p.special) continue;
          const dx = bh.x - p.x;
          const dy = bh.y - p.y;
          const dist = Math.hypot(dx, dy) || 1e-4;
          if (dist < SPECIAL.blackHolePull) {
            const pull = 700 * (1 - dist / SPECIAL.blackHolePull) * h;
            p.vx += dx / dist * pull;
            p.vy += dy / dist * pull;
          }
          if (dist < bh.r + p.r && p.level <= SPECIAL.blackHoleAbsorbLevel) {
            absorbed.add(p);
          }
        }
      }
      for (const p of absorbed) {
        const idx = world.planets.indexOf(p);
        if (idx >= 0) world.planets.splice(idx, 1);
        if (world.handlers.onAbsorb) world.handlers.onAbsorb(p.x, p.y, p.level);
      }
    }
    function specialSweep() {
      for (let i = world.planets.length - 1; i >= 0; i--) {
        const j = world.planets[i];
        if (j.special !== "joker") continue;
        for (const p of world.planets) {
          if (p === j || p.special) continue;
          const dx = p.x - j.x;
          const dy = p.y - j.y;
          const dist = Math.hypot(dx, dy);
          if (dist < j.r + p.r + MERGE_EPS) {
            const nl = Math.min(MAX_LEVEL, p.level + 1);
            const ox = p.x;
            const oy = p.y;
            removePlanet(j);
            p.level = nl;
            p.r = radiusOf(nl);
            if (world.handlers.onJoker) world.handlers.onJoker(nl, ox, oy);
            break;
          }
        }
      }
    }
    function substep(h) {
      for (const p of world.planets) integrate(p, h);
      blackHoleStep(h);
      for (let iter = 0; iter < PHYSICS.solverIterations; iter++) {
        for (const p of world.planets) collideWalls(p);
        const n = world.planets.length;
        for (let i = 0; i < n; i++) {
          for (let j = i + 1; j < n; j++) {
            collidePair(world.planets[i], world.planets[j]);
          }
        }
      }
      for (const p of world.planets) p.isMerging = false;
      for (let c = 0; c < MAX_CASCADE; c++) {
        const done = mergeSweep();
        if (done === 0) break;
      }
      specialSweep();
    }
    world.step = function(dt) {
      dt = Math.min(dt, PHYSICS.maxDt);
      const steps = Math.max(1, Math.round(dt / PHYSICS.fixedDt));
      const h = dt / steps;
      for (let i = 0; i < steps; i++) substep(h);
      world.time += dt;
      world.wallFlash = Math.max(0, world.wallFlash - dt);
      for (let i = world.planets.length - 1; i >= 0; i--) {
        const p = world.planets[i];
        if (p.special === "blackhole" && world.time - p.born > SPECIAL.blackHoleLife) {
          world.planets.splice(i, 1);
        }
      }
      world.updateLoss(dt);
    };
    world.updateLoss = function(dt) {
      let above = false;
      for (const p of world.planets) {
        if (p.landed && p.y < WORLD.lossLineY) {
          above = true;
          break;
        }
      }
      if (above) {
        world.lossTimer += dt;
        world.danger = true;
        if (world.lossTimer >= WORLD.lossTime && !world.gameOver) {
          world.gameOver = true;
          if (world.handlers.onGameOver) world.handlers.onGameOver();
        }
      } else {
        world.lossTimer = 0;
        world.danger = false;
      }
    };
    world.shake = function() {
      for (const p of world.planets) {
        p.vx += (Math.random() * 2 - 1) * GAME.shakePower;
        p.vy += (Math.random() * -1.1 - 0.1) * GAME.shakePower;
        p.landed = true;
      }
      return world.planets.length;
    };
    world.removeSmall = function() {
      const removed = [];
      for (let i = world.planets.length - 1; i >= 0; i--) {
        const p = world.planets[i];
        if (p.level <= GAME.removeSmallMaxLevel) {
          removed.push({ x: p.x, y: p.y, r: p.r, level: p.level });
          world.planets.splice(i, 1);
        }
      }
      return removed;
    };
    world.reset = function() {
      world.planets.length = 0;
      world.time = 0;
      world.lossTimer = 0;
      world.danger = false;
      world.gameOver = false;
      world.wallFlash = 0;
      world.restitution = PHYSICS.restitution;
      world.tremorPower = 0;
    };
    return world;
  }

  // src/audio.js
  var ctx = null;
  var master = null;
  var muted = false;
  function ensureCtx() {
    if (typeof window === "undefined") return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.8;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {
      });
    }
    return ctx;
  }
  function unlock() {
    ensureCtx();
  }
  function setMuted(m) {
    muted = !!m;
    if (master) master.gain.value = muted ? 0 : 0.8;
  }
  function tone(freq, duration, type = "sine", vol = 0.3, delay = 0, slideTo = null) {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
    g.gain.setValueAtTime(1e-4, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 8e-3);
    g.gain.exponentialRampToValueAtTime(1e-4, t0 + duration);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }
  function noiseBurst(duration = 0.12, vol = 0.25, delay = 0) {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const len = Math.max(1, Math.floor(c.sampleRate * duration));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t2 = i / len;
      data[i] = (Math.random() * 2 - 1) * (1 - t2) * (1 - t2);
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(1e-4, t0 + duration);
    const filter = c.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1200, t0);
    filter.frequency.exponentialRampToValueAtTime(200, t0 + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t0);
  }
  function playDrop() {
    tone(340, 0.16, "sine", 0.18, 0, 160);
    noiseBurst(0.1, 0.16, 0.02);
  }
  function playMerge(level = 0, combo = 1) {
    const lvlShift = Math.min(level, 15) / 12;
    const comboShift = Math.min(Math.max(0, combo - 1), 10) / 12;
    const base = 220 * Math.pow(2, lvlShift + comboShift);
    tone(base, 0.26, "sine", 0.26, 0, base * 1.02);
    tone(base * 1.5, 0.32, "triangle", 0.18, 0.04, base * 1.5);
    tone(base * 2, 0.38, "sine", 0.1, 0.08, base * 2);
    noiseBurst(0.07, 0.1, 0);
  }
  function playSupernova() {
    tone(60, 0.7, "sawtooth", 0.3, 0, 40);
    noiseBurst(0.5, 0.35, 0.02);
    tone(880, 0.5, "sine", 0.2, 0.05, 440);
  }
  function playGameOver() {
    tone(330, 0.3, "sine", 0.25, 0, 220);
    tone(220, 0.4, "sine", 0.25, 0.25, 110);
  }
  function playClick() {
    tone(600, 0.08, "square", 0.12, 0, 500);
  }
  function playShake() {
    for (let i = 0; i < 6; i++) {
      noiseBurst(0.08, 0.2, i * 0.05);
    }
    tone(120, 0.4, "sawtooth", 0.12, 0, 60);
  }
  function playReward() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((f, i) => tone(f, 0.18, "triangle", 0.2, i * 0.09));
  }
  function playFanfare() {
    const notes = [523, 659, 784, 1046, 1318];
    notes.forEach((f, i) => tone(f, 0.22, "triangle", 0.2, i * 0.09));
    tone(1568, 0.5, "sine", 0.16, 0.45);
  }
  function playPause() {
    tone(500, 0.12, "sine", 0.18, 0, 360);
  }
  function playEventWarn() {
    tone(660, 0.14, "square", 0.13, 0);
    tone(660, 0.14, "square", 0.13, 0.2);
  }
  function playFever() {
    const notes = [523, 659, 784, 1046, 1318, 1568];
    notes.forEach((f, i) => tone(f, 0.16, "triangle", 0.2, i * 0.06));
  }
  function playJoker() {
    tone(880, 0.18, "sine", 0.2, 0, 1400);
    tone(1760, 0.3, "sine", 0.14, 0.06, 2200);
  }
  function playAbsorb() {
    tone(300, 0.25, "sawtooth", 0.16, 0, 80);
    noiseBurst(0.15, 0.12, 0);
  }
  function playQuest() {
    const notes = [784, 1046, 1318];
    notes.forEach((f, i) => tone(f, 0.2, "triangle", 0.2, i * 0.08));
  }

  // src/sdk.js
  var LS_BEST = "pdm_best";
  var LS_SOUND = "pdm_sound";
  var LS_LANG = "pdm_lang";
  var LS_BEST_HARD = "pdm_best_hardcore";
  var LS_MODE = "pdm_mode";
  var ysdk = null;
  var mock = true;
  var lifecyclePaused = false;
  var adShowing = false;
  var lastPaused = false;
  var listeners = { pause: [], resume: [] };
  function emit(name) {
    const list = listeners[name] || [];
    for (const cb of list) cb();
  }
  function updatePause() {
    const should = lifecyclePaused || adShowing;
    if (should !== lastPaused) {
      lastPaused = should;
      emit(should ? "pause" : "resume");
    }
  }
  function onVisibilityChange() {
    recomputeLifecycle();
  }
  var hasFocus = typeof document !== "undefined" ? document.hasFocus() : true;
  function recomputeLifecycle() {
    const hidden = typeof document !== "undefined" && document.hidden;
    lifecyclePaused = hidden || !hasFocus;
    updatePause();
  }
  function onBlur() {
    hasFocus = false;
    recomputeLifecycle();
  }
  function onFocus() {
    hasFocus = true;
    recomputeLifecycle();
  }
  function loadLocal() {
    let best = 0;
    let bestHardcore = 0;
    let sound = true;
    let lang2 = null;
    let mode = null;
    try {
      const b = parseInt(localStorage.getItem(LS_BEST) || "0", 10);
      if (!Number.isNaN(b)) best = b;
      const bh = parseInt(localStorage.getItem(LS_BEST_HARD) || "0", 10);
      if (!Number.isNaN(bh)) bestHardcore = bh;
      const s = localStorage.getItem(LS_SOUND);
      if (s !== null) sound = s === "1";
      const l = localStorage.getItem(LS_LANG);
      if (l) lang2 = l;
      const m = localStorage.getItem(LS_MODE);
      if (m) mode = m;
    } catch (e) {
    }
    return { best, bestHardcore, sound, lang: lang2, mode };
  }
  function saveLocal(data) {
    try {
      if (typeof data.best === "number") localStorage.setItem(LS_BEST, String(Math.round(data.best)));
      if (typeof data.bestHardcore === "number") localStorage.setItem(LS_BEST_HARD, String(Math.round(data.bestHardcore)));
      if (typeof data.sound === "boolean") localStorage.setItem(LS_SOUND, data.sound ? "1" : "0");
      if (typeof data.lang === "string") localStorage.setItem(LS_LANG, data.lang);
      if (typeof data.mode === "string") localStorage.setItem(LS_MODE, data.mode);
    } catch (e) {
    }
  }
  async function initSDK() {
    if (typeof window !== "undefined" && typeof window.YaGames !== "undefined") {
      try {
        ysdk = await window.YaGames.init();
        mock = false;
        if (ysdk && typeof ysdk.on === "function") {
          try {
            ysdk.on("game_api_pause", () => {
              lifecyclePaused = true;
              updatePause();
            });
            ysdk.on("game_api_resume", () => {
              lifecyclePaused = false;
              updatePause();
            });
          } catch (e) {
          }
        }
      } catch (e) {
        ysdk = null;
        mock = true;
      }
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    return mock;
  }
  function loadingReady() {
    var _a, _b, _c;
    try {
      (_c = (_b = (_a = ysdk == null ? void 0 : ysdk.features) == null ? void 0 : _a.LoadingAPI) == null ? void 0 : _b.ready) == null ? void 0 : _c.call(_b);
    } catch (e) {
    }
  }
  function gameplayStart() {
    var _a, _b, _c;
    try {
      (_c = (_b = (_a = ysdk == null ? void 0 : ysdk.features) == null ? void 0 : _a.GameplayAPI) == null ? void 0 : _b.start) == null ? void 0 : _c.call(_b);
    } catch (e) {
    }
  }
  function gameplayStop() {
    var _a, _b, _c;
    try {
      (_c = (_b = (_a = ysdk == null ? void 0 : ysdk.features) == null ? void 0 : _a.GameplayAPI) == null ? void 0 : _b.stop) == null ? void 0 : _c.call(_b);
    } catch (e) {
    }
  }
  function detectLang() {
    if (!mock && ysdk && ysdk.environment && ysdk.environment.i18n && ysdk.environment.i18n.lang) {
      return ysdk.environment.i18n.lang;
    }
    return typeof navigator !== "undefined" && navigator.language || "ru";
  }
  function getEnvironment() {
    const env = !mock && ysdk && ysdk.environment ? ysdk.environment : null;
    const appId = env && env.app ? env.app.id : "";
    const lang2 = detectLang();
    let payload = env && typeof env.payload === "string" ? env.payload : void 0;
    let referrer = env && env.referrer && env.referrer.type === "promo" ? env.referrer : void 0;
    if ((!payload || !referrer) && typeof location !== "undefined") {
      try {
        const p = new URLSearchParams(location.search);
        if (!payload && p.get("payload")) payload = p.get("payload");
        if (!referrer && p.get("promo_id")) {
          referrer = {
            type: "promo",
            promoId: p.get("promo_id"),
            intent: p.get("intent") || void 0,
            inappId: p.get("inapp_id") || void 0
          };
        }
      } catch (e) {
      }
    }
    return { appId, lang: lang2, payload, referrer };
  }
  async function loadData() {
    if (!mock && ysdk) {
      try {
        const player = await ysdk.getPlayer();
        const d = await player.getData() || {};
        const best = Number(d.best) || 0;
        const bestHardcore = Number(d.bestHardcore) || 0;
        const sound = d.sound !== false;
        const lang2 = d.lang || null;
        const mode = d.mode || null;
        return { best, bestHardcore, sound, lang: lang2, mode };
      } catch (e) {
      }
    }
    return loadLocal();
  }
  async function saveData(data) {
    saveLocal(data);
    if (!mock && ysdk) {
      try {
        const player = await ysdk.getPlayer();
        await player.setData({
          best: Math.round(data.best || 0),
          bestHardcore: Math.round(data.bestHardcore || 0),
          sound: !!data.sound,
          lang: data.lang || void 0,
          mode: data.mode || void 0
        });
      } catch (e) {
      }
    }
  }
  function showFullscreenAdv() {
    return new Promise((resolve) => {
      if (mock || !ysdk || !ysdk.adv || typeof ysdk.adv.showFullscreenAdv !== "function") {
        resolve(false);
        return;
      }
      adShowing = true;
      updatePause();
      try {
        ysdk.adv.showFullscreenAdv({
          callbacks: {
            onClose: () => {
              adShowing = false;
              updatePause();
              resolve(true);
            },
            onError: () => {
              adShowing = false;
              updatePause();
              resolve(false);
            }
          }
        });
      } catch (e) {
        adShowing = false;
        updatePause();
        resolve(false);
      }
    });
  }
  function showRewardedVideo() {
    return new Promise((resolve) => {
      if (mock || !ysdk || !ysdk.adv || typeof ysdk.adv.showRewardedVideo !== "function") {
        resolve(true);
        return;
      }
      adShowing = true;
      updatePause();
      let settled = false;
      const done = (rewarded) => {
        if (settled) return;
        settled = true;
        adShowing = false;
        updatePause();
        resolve(rewarded);
      };
      try {
        ysdk.adv.showRewardedVideo({
          callbacks: {
            onOpen: () => {
            },
            onRewarded: () => done(true),
            onClose: () => done(false),
            onError: () => done(false)
          }
        });
      } catch (e) {
        done(false);
      }
    });
  }
  function onPause(cb) {
    listeners.pause.push(cb);
  }
  function onResume(cb) {
    listeners.resume.push(cb);
  }

  // src/state.js
  var Phase = {
    LOADING: "loading",
    MENU: "menu",
    PLAYING: "playing",
    GAME_OVER: "gameover"
  };
  var now = () => performance.now() / 1e3;
  function createGame() {
    const game2 = {
      phase: Phase.LOADING,
      paused: false,
      manualPause: false,
      autoPause: false,
      score: 0,
      displayScore: 0,
      best: 0,
      bestHardcore: 0,
      soundOn: true,
      newBest: false,
      lang: "ru",
      modeId: "classic",
      combo: 1,
      maxCombo: 1,
      lastMergeAt: -1e9,
      maxLevel: 0,
      queue: [],
      // [{kind:'planet',level} | {kind:'special',special}]
      aimX: 0,
      aimSmoothX: 0,
      dropCooldownTimer: 0,
      freeShakeUsed: 0,
      lastInterstitialAt: -1e9,
      gameOverAt: 0,
      shakeFlash: 0,
      shakeStrength: 0,
      levelIdx: 0,
      levelFrom: 0,
      levelFade: 1,
      bannerTimer: 0,
      eventTimer: 14,
      eventType: null,
      eventTimeLeft: 0,
      eventWarnTimer: 0,
      feverMeter: 0,
      feverActive: false,
      feverTimeLeft: 0,
      quests: [],
      toasts: [],
      world: null
    };
    game2.world = createWorld({
      onMerge: (lvl, x, y) => game2.onMerge(lvl, x, y),
      onSupernova: (x, y) => game2.onSupernova(x, y),
      onJoker: (lvl, x, y) => game2.onJoker(lvl, x, y),
      onAbsorb: (x, y, lvl) => game2.onAbsorb(x, y, lvl),
      onGameOver: () => game2.endGame()
    });
    game2.getMode = function() {
      return DIFFICULTY_MODES[game2.modeId] || DIFFICULTY_MODES.classic;
    };
    game2.toggleMode = function() {
      game2.modeId = game2.modeId === "classic" ? "hardcore" : "classic";
      saveData({ best: game2.best, bestHardcore: game2.bestHardcore, sound: game2.soundOn, lang: game2.lang, mode: game2.modeId });
      return game2.modeId;
    };
    game2.getBest = function() {
      return game2.modeId === "hardcore" ? game2.bestHardcore : game2.best;
    };
    game2.rollPlanetLevel = function() {
      const max = difficultyFor(game2.levelIdx).spawnMax;
      const weights = spawnWeights(max);
      const total = weights.reduce((a, b) => a + b, 0);
      let r = Math.random() * total;
      for (let i = 0; i <= max; i++) {
        r -= weights[i];
        if (r <= 0) return i;
      }
      return 0;
    };
    game2.rollQueueItem = function() {
      const r = Math.random();
      if (r < SPECIAL.jokerChance) return { kind: "special", special: "joker" };
      if (r < SPECIAL.jokerChance + SPECIAL.blackHoleChance) return { kind: "special", special: "blackhole" };
      return { kind: "planet", level: game2.rollPlanetLevel() };
    };
    game2.fillQueue = function() {
      game2.queue = [game2.rollQueueItem(), game2.rollQueueItem()];
    };
    game2.applyLevel = function(idx) {
      if (idx <= game2.levelIdx || idx >= LEVELS.length) return;
      game2.levelFrom = game2.levelIdx;
      game2.levelIdx = idx;
      game2.levelFade = 0;
      game2.bannerTimer = 2.6;
      const d = difficultyFor(idx);
      game2.eventType = null;
      game2.eventTimeLeft = 0;
      game2.eventWarnTimer = 0;
      game2.eventTimer = d.event ? d.eventInterval[0] + Math.random() * (d.eventInterval[1] - d.eventInterval[0]) : 12;
      game2.applyLevelModifiers();
      playFanfare();
    };
    game2.checkLevel = function() {
      const idx = levelIndexForScore(game2.score);
      if (idx > game2.levelIdx) game2.applyLevel(idx);
    };
    game2.scoreMult = function() {
      let m = game2.getMode().scoreMult;
      if (game2.feverActive) m *= FEVER.scoreMult;
      return m;
    };
    game2.addScore = function(pts) {
      game2.score += Math.round(pts);
      if (game2.score > game2.getBest()) {
        if (game2.modeId === "hardcore") game2.bestHardcore = game2.score;
        else game2.best = game2.score;
        game2.newBest = true;
      }
      game2.checkLevel();
    };
    game2.activateFever = function() {
      if (game2.feverActive) return;
      game2.feverActive = true;
      game2.feverTimeLeft = FEVER.duration;
      game2.feverMeter = FEVER.meterMax;
      playFever();
      game2.addToast(t("fever"), "#ffdf66");
    };
    game2.updateFever = function(dt) {
      if (game2.feverActive) {
        game2.feverTimeLeft -= dt;
        if (game2.feverTimeLeft <= 0) {
          game2.feverActive = false;
          game2.feverMeter = 0;
        }
      } else {
        game2.feverMeter = Math.max(0, game2.feverMeter - FEVER.decayPerSec * dt);
      }
    };
    game2.addToast = function(text2, color = "#eef1ff") {
      game2.toasts.push({ text: text2, color, time: 3 });
    };
    game2.updateToasts = function(dt) {
      for (let i = game2.toasts.length - 1; i >= 0; i--) {
        game2.toasts[i].time -= dt;
        if (game2.toasts[i].time <= 0) game2.toasts.splice(i, 1);
      }
    };
    game2.pickQuests = function() {
      const pool = [...QUESTS];
      const picked = [];
      for (let i = 0; i < QUEST_COUNT && pool.length; i++) {
        const idx = Math.floor(Math.random() * pool.length);
        const def = pool.splice(idx, 1)[0];
        picked.push({ def, progress: 0, done: false });
      }
      game2.quests = picked;
    };
    game2.questProgress = function(q) {
      switch (q.def.metric) {
        case "combo":
          return game2.maxCombo;
        case "level":
          return game2.levelIdx + 1;
        case "planet":
          return game2.maxLevel;
        case "score":
          return game2.score;
        default:
          return 0;
      }
    };
    game2.checkQuests = function() {
      for (const q of game2.quests) {
        if (q.done) continue;
        q.progress = game2.questProgress(q);
        if (q.progress >= q.def.target) {
          q.done = true;
          game2.freeShakeUsed = Math.max(0, game2.freeShakeUsed - QUEST_REWARD_FREE_SHAKES);
          playQuest();
          const name = game2.lang === "en" ? q.def.en : q.def.ru;
          game2.addToast("\u2605 " + t("questDone") + " " + name + " \u2014 " + t("reward"), "#7fd17f");
        }
      }
    };
    game2.onMerge = function(newLevel, x, y) {
      const cur = now();
      if (cur - game2.lastMergeAt < COMBO_WINDOW) game2.combo += 1;
      else game2.combo = 1;
      game2.lastMergeAt = cur;
      game2.maxCombo = Math.max(game2.maxCombo, game2.combo);
      const fastRhythmBonus = game2.eventType === "fastRhythm" ? EVENT_PARAMS.fastRhythm.comboBonus : 0;
      const mult = game2.combo + fastRhythmBonus;
      const pts = scoreForNewLevel(newLevel) * mult * game2.scoreMult();
      game2.addScore(pts);
      const prevMax = game2.maxLevel;
      game2.maxLevel = Math.max(game2.maxLevel, newLevel);
      if (newLevel >= 11 && newLevel > prevMax) {
        const nm = game2.lang === "en" ? PLANETS[newLevel].nameEn : PLANETS[newLevel].nameRu;
        game2.addToast("\u2605 " + t("newPlanet") + ": " + nm, "#7fd17f");
        playQuest();
      }
      game2.shakeFlash = Math.max(game2.shakeFlash, 0.28);
      game2.shakeStrength = Math.max(game2.shakeStrength, 1 + newLevel * 0.6);
      game2.feverMeter = Math.min(FEVER.meterMax, game2.feverMeter + FEVER.gainPerMerge + (game2.combo >= FEVER.triggerCombo ? FEVER.gainPerMerge : 0));
      if (game2.feverMeter >= FEVER.meterMax) game2.activateFever();
      const color = PLANETS[Math.min(newLevel, MAX_LEVEL)].colors[0];
      burst(x, y, color, 16, 240);
      ring(x, y, "#ffffff", 4, 60, 2.5);
      ring(x, y, color, 6, 90, 2, 0.5);
      playMerge(newLevel, game2.combo);
      const r = PLANETS[Math.min(newLevel, MAX_LEVEL)].radius;
      floatText(x, y - r * 0.6, "+" + Math.round(pts), "#ffffff", 22);
      if (mult >= 2) {
        floatText(x, y - r * 0.6 - 24, t("combo", { n: mult }), "#ffd95a", 16, -46);
      }
      if (newLevel === MAX_LEVEL) {
        floatText(x, y - r - 30, "\u2600 " + t("goal"), "#ffdf66", 26, -40);
      }
    };
    game2.onSupernova = function(x, y) {
      const pts = BIG_BANG_SCORE * Math.max(1, game2.combo) * game2.scoreMult();
      game2.addScore(pts);
      game2.shakeFlash = Math.max(game2.shakeFlash, 0.7);
      game2.shakeStrength = Math.max(game2.shakeStrength, 14);
      burst(x, y, "#ffffff", 60, 600);
      burst(x, y, "#ffdf66", 40, 480);
      burst(x, y, "#ff9a5a", 30, 400);
      ring(x, y, "#ffffff", 10, 210, 6, 1);
      ring(x, y, "#ffdf66", 4, 140, 4, 0.9);
      floatText(x, y, "\u{1F4A5} BIG BANG!", "#ffdf66", 34, -50);
      floatText(x, y - 28, "+" + Math.round(pts), "#ffffff", 26, -40);
      playSupernova();
    };
    game2.onJoker = function(newLevel, x, y) {
      game2.addScore(scoreForNewLevel(Math.max(0, newLevel - 1)) * game2.scoreMult());
      const prevMaxJ = game2.maxLevel;
      game2.maxLevel = Math.max(game2.maxLevel, newLevel);
      if (newLevel >= 11 && newLevel > prevMaxJ) {
        const nm = game2.lang === "en" ? PLANETS[newLevel].nameEn : PLANETS[newLevel].nameRu;
        game2.addToast("\u2605 " + t("newPlanet") + ": " + nm, "#7fd17f");
        playQuest();
      }
      burst(x, y, "#b7ffd0", 20, 260);
      ring(x, y, "#b7ffd0", 4, 80, 2.5, 0.5);
      floatText(x, y - 30, t("joker") + "!", "#b7ffd0", 20, -46);
      playJoker();
    };
    game2.onAbsorb = function(x, y, level) {
      game2.addScore(SPECIAL.blackHoleScore);
      burst(x, y, "#9a6aff", 8, 180);
      playAbsorb();
    };
    game2.drop = function(worldX) {
      if (game2.phase !== Phase.PLAYING || game2.paused) return;
      if (game2.dropCooldownTimer > 0) return;
      const item = game2.queue[0];
      if (item.kind === "special") game2.world.spawnSpecial(item.special, worldX);
      else game2.world.spawn(item.level, worldX);
      playDrop();
      game2.queue.shift();
      game2.queue.push(game2.rollQueueItem());
      game2.dropCooldownTimer = GAME.dropCooldown;
    };
    game2.applyShake = function() {
      game2.world.shake();
      game2.shakeFlash = 0.4;
      game2.shakeStrength = 6;
      playShake();
    };
    game2.shake = async function() {
      if (game2.phase !== Phase.PLAYING || game2.paused) return;
      if (game2.freeShakeUsed < GAME.shakeFreeUses) {
        game2.freeShakeUsed += 1;
        game2.applyShake();
        return;
      }
      const ok = await showRewardedVideo();
      if (ok) game2.applyShake();
    };
    game2.removeSmall = async function() {
      if (game2.phase !== Phase.PLAYING || game2.paused) return;
      const ok = await showRewardedVideo();
      if (!ok) return;
      const removed = game2.world.removeSmall();
      for (const p of removed) {
        burst(p.x, p.y, "#ffffff", 10, 200);
        ring(p.x, p.y, "#9fb6f0", 4, p.r + 18, 2, 0.4);
      }
      playReward();
    };
    game2.pause = function() {
      if (game2.phase !== Phase.PLAYING) return;
      game2.manualPause = true;
      playPause();
    };
    game2.resume = function() {
      if (game2.manualPause) {
        game2.manualPause = false;
        playPause();
      }
    };
    game2.togglePause = function() {
      if (game2.phase !== Phase.PLAYING) return;
      if (game2.paused) game2.resume();
      else game2.pause();
    };
    game2.goToMenu = function() {
      game2.manualPause = false;
      game2.autoPause = false;
      game2.paused = false;
      game2.phase = Phase.MENU;
      gameplayStop();
    };
    game2.setLanguage = function(lang2) {
      game2.lang = lang2;
      setLang(lang2);
      saveData({ best: game2.best, bestHardcore: game2.bestHardcore, sound: game2.soundOn, lang: lang2, mode: game2.modeId });
    };
    game2.startGame = function() {
      game2.world.reset();
      clear();
      game2.score = 0;
      game2.displayScore = 0;
      game2.newBest = false;
      game2.combo = 1;
      game2.maxCombo = 1;
      game2.lastMergeAt = -1e9;
      game2.maxLevel = 0;
      game2.aimX = 0;
      game2.aimSmoothX = 0;
      game2.dropCooldownTimer = 0;
      game2.freeShakeUsed = 0;
      game2.shakeFlash = 0;
      game2.shakeStrength = 0;
      game2.levelIdx = 0;
      game2.levelFrom = 0;
      game2.levelFade = 1;
      game2.bannerTimer = 0;
      game2.eventTimer = 14;
      game2.eventType = null;
      game2.eventTimeLeft = 0;
      game2.eventWarnTimer = 0;
      game2.feverMeter = 0;
      game2.feverActive = false;
      game2.feverTimeLeft = 0;
      game2.toasts.length = 0;
      game2.manualPause = false;
      game2.autoPause = false;
      game2.paused = false;
      game2.pickQuests();
      game2.fillQueue();
      game2.applyLevelModifiers();
      game2.phase = Phase.PLAYING;
      gameplayStart();
    };
    game2.endGame = function() {
      if (game2.phase !== Phase.PLAYING) return;
      game2.phase = Phase.GAME_OVER;
      game2.gameOverAt = now();
      game2.manualPause = false;
      gameplayStop();
      playGameOver();
      saveData({ best: game2.best, bestHardcore: game2.bestHardcore, sound: game2.soundOn, lang: game2.lang, mode: game2.modeId });
    };
    game2.restart = async function() {
      const cur = now();
      if (game2.phase === Phase.GAME_OVER && cur - game2.lastInterstitialAt > GAME.interstitialCooldown) {
        await showFullscreenAdv();
        game2.lastInterstitialAt = now();
      }
      game2.startGame();
    };
    game2.canRestart = function() {
      return game2.phase === Phase.GAME_OVER && now() - game2.gameOverAt > 0.5;
    };
    game2.applyMute = function() {
      setMuted(!game2.soundOn || game2.paused);
    };
    game2.toggleSound = function() {
      game2.soundOn = !game2.soundOn;
      game2.applyMute();
      saveData({ best: game2.best, bestHardcore: game2.bestHardcore, sound: game2.soundOn, lang: game2.lang, mode: game2.modeId });
      return game2.soundOn;
    };
    game2.setSound = function(on) {
      game2.soundOn = !!on;
      game2.applyMute();
    };
    game2.applyLevelModifiers = function() {
      const d = difficultyFor(game2.levelIdx);
      const mode = game2.getMode();
      let g = d.gravity * (1 + mode.gravityExtra);
      if (game2.eventType === "gravityAnomaly") g *= EVENT_PARAMS.gravityAnomaly.gravityMult;
      game2.world.gravityScale = g;
      game2.world.restitution = d.restitution;
      game2.world.windX = game2.eventType === "solarWind" ? EVENT_PARAMS.solarWind.windX : 0;
      game2.world.tremorPower = game2.eventType === "meteorTremor" ? EVENT_PARAMS.meteorTremor.power : 0;
    };
    game2.triggerEvent = function() {
      const d = difficultyFor(game2.levelIdx);
      if (!d.event) return;
      game2.eventType = d.event;
      game2.eventTimeLeft = EVENT_PARAMS[d.event].duration;
      game2.eventWarnTimer = EVENT_PARAMS[d.event].warn;
      playEventWarn();
    };
    game2.updateEvents = function(dt) {
      const d = difficultyFor(game2.levelIdx);
      const aggro = game2.getMode().eventAggro;
      if (!d.event) {
        game2.eventType = null;
        game2.applyLevelModifiers();
        return;
      }
      if (game2.eventType) {
        game2.eventWarnTimer = Math.max(0, game2.eventWarnTimer - dt);
        game2.eventTimeLeft -= dt;
        if (game2.eventTimeLeft <= 0) {
          game2.eventType = null;
          game2.eventTimer = (d.eventInterval[0] + Math.random() * (d.eventInterval[1] - d.eventInterval[0])) * aggro;
        }
      } else {
        game2.eventTimer -= dt;
        if (game2.eventTimer <= 0) game2.triggerEvent();
      }
      game2.applyLevelModifiers();
    };
    game2.update = function(dt) {
      game2.dropCooldownTimer = Math.max(0, game2.dropCooldownTimer - dt);
      game2.shakeFlash = Math.max(0, game2.shakeFlash - dt);
      game2.bannerTimer = Math.max(0, game2.bannerTimer - dt);
      game2.displayScore += (game2.score - game2.displayScore) * Math.min(1, dt * 12);
      game2.aimSmoothX += (game2.aimX - game2.aimSmoothX) * Math.min(1, dt * 16);
      if (game2.levelFade < 1) game2.levelFade = Math.min(1, game2.levelFade + dt / 1.2);
      const wasPaused = game2.paused;
      game2.paused = game2.manualPause || game2.autoPause;
      if (game2.paused !== wasPaused) {
        if (game2.phase === Phase.PLAYING) {
          if (game2.paused) gameplayStop();
          else gameplayStart();
        }
        game2.applyMute();
      }
      const running = game2.phase === Phase.PLAYING && !game2.paused && !game2.world.gameOver;
      if (running) {
        game2.updateEvents(dt);
        game2.updateFever(dt);
        game2.checkQuests();
        game2.world.step(dt);
      }
      if (!game2.paused) update(dt);
      game2.updateToasts(dt);
    };
    return game2;
  }

  // src/render.js
  var canvas = null;
  var ctx2 = null;
  var dpr = 1;
  var cssW = 0;
  var cssH = 0;
  var view = { scale: 1, ox: 0, oy: 0 };
  var layout = null;
  var isDesktop = true;
  var buttons = [];
  var stars = [];
  var nebula = [];
  var pointer = { x: -9999, y: -9999, down: false };
  var promo = { on: false, hideGlass: false };
  var TAU = Math.PI * 2;
  function init(canvasEl) {
    canvas = canvasEl;
    ctx2 = canvas.getContext("2d");
    seedStars();
    seedNebula();
  }
  function resize(width, height) {
    cssW = width;
    cssH = height;
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.max(1, Math.round(cssW * dpr));
    canvas.height = Math.max(1, Math.round(cssH * dpr));
    canvas.style.width = cssW + "px";
    canvas.style.height = cssH + "px";
    computeLayout();
  }
  function setPointer(x, y) {
    pointer.x = x;
    pointer.y = y;
  }
  function setPointerDown(d) {
    pointer.down = d;
  }
  function setPromo(p) {
    promo = p || { on: false };
  }
  function seedStars() {
    stars = [];
    let s = 987654321;
    const rnd = () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
    for (let i = 0; i < 140; i++) {
      stars.push({
        x: rnd(),
        y: rnd(),
        r: 0.3 + rnd() * 1.4,
        depth: 0.3 + rnd() * 0.7,
        // 0.3..1 (ближе = больше)
        ph: rnd() * TAU
      });
    }
  }
  function seedNebula() {
    nebula = [];
    let s = 1234567;
    const rnd = () => {
      s = (s * 1103515245 + 12345) % 2147483648;
      return s / 2147483648;
    };
    for (let i = 0; i < 4; i++) {
      nebula.push({ x: rnd(), y: rnd(), r: 0.22 + rnd() * 0.35, ph: rnd() * TAU, spd: 4e-3 + rnd() * 8e-3 });
    }
  }
  function computeLayout() {
    isDesktop = cssW >= 760;
    let sidePanel = 0, topBar = 0, bottomBar = 0;
    if (isDesktop) {
      sidePanel = Math.max(150, Math.min(240, cssW * 0.2));
    } else {
      topBar = 68;
      bottomBar = 104;
    }
    const availX = sidePanel + 12;
    const availY = topBar + 8;
    const availW = cssW - sidePanel * 2 - 24;
    const availH = cssH - topBar - bottomBar - 16;
    const worldLeft = -(WORLD.width / 2 + WORLD.wall + 20);
    const worldRight = WORLD.width / 2 + WORLD.wall + 20;
    const worldTop = WORLD.spawnY - 50;
    const worldBottom = WORLD.height + WORLD.wall + 20;
    const renderW = worldRight - worldLeft;
    const renderH = worldBottom - worldTop;
    const scale = Math.min(availW / renderW, availH / renderH);
    const offsetX = availX + (availW - renderW * scale) / 2;
    const offsetY = availY + (availH - renderH * scale) / 2;
    view = {
      scale,
      ox: offsetX - worldLeft * scale,
      oy: offsetY - worldTop * scale
    };
    layout = { availX, availY, availW, availH, sidePanel, topBar, bottomBar };
  }
  function worldToScreen(wx, wy) {
    return { x: view.ox + wx * view.scale, y: view.oy + wy * view.scale };
  }
  function screenToWorld(sx, sy) {
    return { x: (sx - view.ox) / view.scale, y: (sy - view.oy) / view.scale };
  }
  function hitButton(sx, sy) {
    for (const b of buttons) {
      if (sx >= b.x && sx <= b.x + b.w && sy >= b.y && sy <= b.y + b.h) return b.id;
    }
    return null;
  }
  function render(game2) {
    if (!ctx2) return;
    buttons = [];
    ctx2.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBackground(game2);
    if (promo.on) {
      if (promo.scene) {
        for (const s of promo.scene) drawPlanetBody(s.x, s.y, s.level, s.r, 7e3 + s.level);
        return;
      }
      ctx2.save();
      ctx2.translate(view.ox, view.oy);
      ctx2.scale(view.scale, view.scale);
      if (!promo.hideGlass) drawGlass(game2);
      drawPlanets(game2);
      drawParticles();
      ctx2.restore();
      return;
    }
    let shx = 0, shy = 0;
    if (game2.shakeFlash > 0) {
      const k = game2.shakeStrength * Math.min(1, game2.shakeFlash / 0.4);
      shx = (Math.random() * 2 - 1) * k;
      shy = (Math.random() * 2 - 1) * k;
    }
    ctx2.save();
    ctx2.translate(view.ox + shx, view.oy + shy);
    ctx2.scale(view.scale, view.scale);
    drawPlayfield(game2);
    ctx2.restore();
    drawUI(game2);
  }
  function mixBg(a, b, t2) {
    if (t2 <= 0) return a;
    if (t2 >= 1) return b;
    return {
      top: lerpColor(a.top, b.top, t2),
      bottom: lerpColor(a.bottom, b.bottom, t2),
      nebula: a.nebula.map((c, i) => lerpColor(c, b.nebula[i] || c, t2)),
      accent: lerpColor(a.accent, b.accent, t2),
      stars: lerpColor(a.stars, b.stars, t2)
    };
  }
  function drawBackground(game2) {
    const from = LEVELS[game2.levelFrom] || LEVELS[0];
    const to = LEVELS[game2.levelIdx] || LEVELS[0];
    const bg = mixBg(from.bg, to.bg, game2.levelFade);
    const g = ctx2.createLinearGradient(0, 0, 0, cssH);
    g.addColorStop(0, bg.top);
    g.addColorStop(1, bg.bottom);
    ctx2.fillStyle = g;
    ctx2.fillRect(0, 0, cssW, cssH);
    drawNebula(bg);
    drawStars(bg);
    drawComets();
    drawTheme(to.theme, bg.accent);
  }
  function drawNebula(bg) {
    const tNow = performance.now() / 1e3;
    for (let i = 0; i < nebula.length; i++) {
      const n = nebula[i];
      const nx = (n.x + tNow * n.spd * 0.1) % 1;
      const ny = (n.y + Math.sin(tNow * 0.05 + n.ph) * 0.03) % 1;
      const px = (nx + 1) % 1 * cssW;
      const py = (ny + 1) % 1 * cssH;
      const pr = n.r * Math.max(cssW, cssH);
      const col = bg.nebula[i % bg.nebula.length];
      const grad = ctx2.createRadialGradient(px, py, 0, px, py, pr);
      grad.addColorStop(0, col);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx2.globalAlpha = 0.5;
      ctx2.fillStyle = grad;
      ctx2.beginPath();
      ctx2.arc(px, py, pr, 0, TAU);
      ctx2.fill();
    }
    ctx2.globalAlpha = 1;
  }
  function drawStars(bg) {
    const tNow = performance.now() / 1e3;
    for (const st of stars) {
      const px = (st.x + tNow * 6e-3 * st.depth) % 1;
      const py = (st.y + tNow * 2e-3 * st.depth) % 1;
      const tw = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(tNow * 2 + st.ph));
      ctx2.globalAlpha = (0.12 + 0.55 * tw) * st.depth;
      ctx2.fillStyle = bg.stars;
      ctx2.beginPath();
      ctx2.arc(px * cssW, py * cssH, st.r * st.depth, 0, TAU);
      ctx2.fill();
    }
    ctx2.globalAlpha = 1;
  }
  function drawComets() {
    const tNow = performance.now() / 1e3;
    ctx2.save();
    for (let i = 0; i < 3; i++) {
      const period = 16 + i * 8;
      const speed = 0.05 + i * 0.02;
      const p = (tNow * speed + i * 0.35) % 1;
      const x = -0.25 * cssW + p * 1.5 * cssW;
      const y = (0.12 + i * 0.26) * cssH + Math.sin(p * TAU + i) * 50;
      const len = 70 + i * 40;
      const ang = Math.atan2(0.45, 1);
      const grad = ctx2.createLinearGradient(x, y, x - Math.cos(ang) * len, y - Math.sin(ang) * len);
      grad.addColorStop(0, "rgba(255,255,255,0.55)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      ctx2.strokeStyle = grad;
      ctx2.lineWidth = 1.6;
      ctx2.beginPath();
      ctx2.moveTo(x, y);
      ctx2.lineTo(x - Math.cos(ang) * len, y - Math.sin(ang) * len);
      ctx2.stroke();
    }
    ctx2.restore();
  }
  function drawPlayfield(game2) {
    drawGlass(game2);
    drawLossLine(game2);
    drawAimGuide(game2);
    drawPlanets(game2);
    drawParticles();
  }
  function roundRect(x, y, w, h, r) {
    ctx2.beginPath();
    ctx2.moveTo(x + r, y);
    ctx2.arcTo(x + w, y, x + w, y + h, r);
    ctx2.arcTo(x + w, y + h, x, y + h, r);
    ctx2.arcTo(x, y + h, x, y, r);
    ctx2.arcTo(x, y, x + w, y, r);
    ctx2.closePath();
  }
  function drawGlass(game2) {
    const halfW = WORLD.width / 2;
    const w = WORLD.wall;
    const x0 = -halfW - w;
    const y0 = -w;
    const gw = WORLD.width + w * 2;
    const gh = WORLD.height + w * 2;
    const from = LEVELS[game2.levelFrom].bg;
    const to = LEVELS[game2.levelIdx].bg;
    const accent = lerpColor(from.accent, to.accent, game2.levelFade);
    const flash = game2.world.wallFlash || 0;
    ctx2.save();
    ctx2.shadowColor = accent;
    ctx2.shadowBlur = 14 + flash * 46;
    ctx2.strokeStyle = accent;
    ctx2.lineWidth = 2 + flash * 2.5;
    roundRect(x0 - 4, y0 - 4, gw + 8, gh + 8, 16);
    ctx2.stroke();
    ctx2.shadowBlur = 0;
    const g = ctx2.createLinearGradient(0, y0, 0, y0 + gh);
    g.addColorStop(0, "rgba(120, 150, 230, 0.10)");
    g.addColorStop(1, "rgba(90, 120, 210, 0.20)");
    ctx2.fillStyle = g;
    roundRect(x0, y0, gw, gh, 12);
    ctx2.fill();
    ctx2.strokeStyle = "rgba(160, 190, 255, 0.45)";
    ctx2.lineWidth = 1.5;
    roundRect(x0, y0, gw, gh, 12);
    ctx2.stroke();
    ctx2.strokeStyle = "rgba(160, 190, 255, 0.22)";
    ctx2.lineWidth = 1.5;
    ctx2.strokeRect(-halfW, 0, WORLD.width, WORLD.height);
    const floor = ctx2.createLinearGradient(0, WORLD.height - 44, 0, WORLD.height + w);
    floor.addColorStop(0, "rgba(160, 190, 255, 0)");
    floor.addColorStop(1, "rgba(160, 190, 255, 0.28)");
    ctx2.fillStyle = floor;
    ctx2.fillRect(-halfW, WORLD.height - 44, WORLD.width, 44 + w);
    ctx2.restore();
  }
  function drawLossLine(game2) {
    const halfW = WORLD.width / 2;
    const danger = game2.world.danger;
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 1e3 * 10);
    ctx2.save();
    if (danger) {
      const gz = ctx2.createLinearGradient(0, 0, 0, WORLD.lossLineY);
      gz.addColorStop(0, "rgba(255, 77, 94, 0)");
      gz.addColorStop(1, "rgba(255, 77, 94, " + (0.12 + 0.1 * pulse) + ")");
      ctx2.fillStyle = gz;
      ctx2.fillRect(-halfW, 0, WORLD.width, WORLD.lossLineY);
    }
    ctx2.strokeStyle = danger ? COLORS.danger : "rgba(255, 77, 94, 0.55)";
    ctx2.lineWidth = danger ? 3 : 2;
    ctx2.setLineDash([8, 6]);
    ctx2.globalAlpha = danger ? 0.7 + 0.3 * pulse : 0.6;
    ctx2.beginPath();
    ctx2.moveTo(-halfW, WORLD.lossLineY);
    ctx2.lineTo(halfW, WORLD.lossLineY);
    ctx2.stroke();
    ctx2.setLineDash([]);
    ctx2.restore();
  }
  function drawAimGuide(game2) {
    var _a;
    if (game2.phase !== Phase.PLAYING) return;
    const item = game2.queue[0] || { kind: "planet", level: 0 };
    const isSpecial = item.kind === "special";
    const r = isSpecial ? item.special === "blackhole" ? SPECIAL.blackHoleRadius : 14 : radiusOf(item.level);
    const x = clamp((_a = game2.aimSmoothX) != null ? _a : game2.aimX, -WORLD.width / 2 + r, WORLD.width / 2 - r);
    const y = WORLD.spawnY;
    let endY = WORLD.height;
    for (const p of game2.world.planets) {
      const dx = p.x - x;
      if (Math.abs(dx) <= p.r && p.y > y) {
        const top = p.y - Math.sqrt(Math.max(0, p.r * p.r - dx * dx));
        if (top < endY) endY = top;
      }
    }
    endY = Math.max(y + r + 4, endY);
    ctx2.save();
    const grad = ctx2.createLinearGradient(0, y + r, 0, endY);
    grad.addColorStop(0, "rgba(127, 208, 255, 0.7)");
    grad.addColorStop(1, "rgba(127, 208, 255, 0.05)");
    ctx2.strokeStyle = grad;
    ctx2.lineWidth = 2;
    ctx2.setLineDash([5, 8]);
    ctx2.beginPath();
    ctx2.moveTo(x, y + r + 4);
    ctx2.lineTo(x, endY);
    ctx2.stroke();
    ctx2.setLineDash([]);
    ctx2.strokeStyle = "rgba(127, 208, 255, 0.35)";
    ctx2.lineWidth = 1.5;
    ctx2.beginPath();
    ctx2.ellipse(x, endY, r, r * 0.35, 0, 0, TAU);
    ctx2.stroke();
    ctx2.restore();
    if (isSpecial) drawSpecialBody(x, y, item.special, r);
    else drawPlanetBody(x, y, item.level, r, 9999 + item.level);
  }
  function spawnScale(age) {
    const d = 0.22;
    if (age >= d) return 1;
    const tt = age / d;
    const c1 = 1.70158;
    const c3 = c1 + 1;
    const e = 1 + c3 * Math.pow(tt - 1, 3) + c1 * Math.pow(tt - 1, 2);
    return clamp(0.15 + 0.85 * e, 0.15, 1.2);
  }
  function seededRand(seed) {
    let s = seed >>> 0 || 1;
    return function() {
      s = s * 1664525 + 1013904223 >>> 0;
      return s / 4294967296;
    };
  }
  function hexToRgba(hex, a) {
    const h = hex.replace("#", "");
    const n = parseInt(h, 16);
    return "rgba(" + (n >> 16 & 255) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + a + ")";
  }
  function drawPlanets(game2) {
    const time = game2.world.time;
    for (const p of game2.world.planets) {
      const s = spawnScale(time - p.born);
      if (p.special) drawSpecialBody(p.x, p.y, p.special, p.r * s);
      else drawPlanetBody(p.x, p.y, p.level, p.r * s, p.id, p.id * 0.9 + time * 0.12);
    }
  }
  function drawPlanetBody(x, y, level, r, seed = 1, spin = 0) {
    const def = PLANETS[level];
    const c0 = def.colors[0];
    const c1 = def.colors[1];
    const type = def.type;
    const rnd = seededRand(seed * 1e3 + level * 7 + 13);
    ctx2.save();
    ctx2.translate(x, y);
    if (r > 3) {
      const rim = ctx2.createRadialGradient(0, 0, r * 0.68, 0, 0, r * 1.35);
      rim.addColorStop(0, "rgba(0,0,0,0)");
      rim.addColorStop(0.8, "rgba(0,0,0,0)");
      rim.addColorStop(1, hexToRgba(def.accent, 0.32));
      ctx2.fillStyle = rim;
      ctx2.beginPath();
      ctx2.arc(0, 0, r * 1.35, 0, TAU);
      ctx2.fill();
    }
    if (type === "star") drawStarGlow(r, "255,224,130", "255,160,60", 2.6);
    else if (type === "redDwarf") drawStarGlow(r, "255,150,90", "200,60,30", 2);
    else if (type === "blueGiant") drawStarGlow(r, "180,210,255", "90,140,255", 2.4);
    else if (type === "neutron") drawStarGlow(r, "190,235,255", "110,170,220", 2.2);
    else if (type === "blackhole") drawStarGlow(r, "255,154,90", "160,60,20", 2.8);
    if (type === "star") drawCorona(r);
    else if (type === "redDwarf") drawFlare(r);
    if (type === "ringed") {
      ctx2.save();
      ctx2.rotate(-0.32);
      ctx2.strokeStyle = "rgba(240, 220, 150, 0.5)";
      ctx2.lineWidth = r * 0.2;
      ctx2.beginPath();
      ctx2.ellipse(0, 0, r * 1.72, r * 0.6, 0, 0, TAU);
      ctx2.stroke();
      ctx2.restore();
    }
    const g = ctx2.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.06, 0, 0, r);
    g.addColorStop(0, def.accent || c0);
    g.addColorStop(0.45, c0);
    g.addColorStop(1, c1);
    ctx2.fillStyle = g;
    ctx2.beginPath();
    ctx2.arc(0, 0, r, 0, TAU);
    ctx2.fill();
    if (type === "blackhole") {
      ctx2.fillStyle = "#000";
      ctx2.beginPath();
      ctx2.arc(0, 0, r * 0.55, 0, TAU);
      ctx2.fill();
    }
    ctx2.save();
    ctx2.beginPath();
    ctx2.arc(0, 0, r, 0, TAU);
    ctx2.clip();
    ctx2.rotate(spin);
    if (type === "asteroid" || type === "moon" || type === "rocky") drawCraters(r, rnd, type === "asteroid");
    else if (type === "atmo") drawSwirls(r, rnd);
    else if (type === "earth") drawContinents(r, rnd);
    else if (type === "gas") drawStripes(r, rnd, true);
    else if (type === "ice") drawStripes(r, rnd, false);
    else if (type === "blueGiant") drawProminences(r, rnd);
    ctx2.restore();
    if (type === "neutron") drawBeams(r);
    if (type === "blackhole") drawAccretion(r);
    if (type === "ringed") {
      ctx2.save();
      ctx2.rotate(-0.32);
      ctx2.strokeStyle = "rgba(240, 220, 150, 0.3)";
      ctx2.lineWidth = r * 0.2;
      ctx2.beginPath();
      ctx2.ellipse(0, 0, r * 1.72, r * 0.6, 0, 0, Math.PI);
      ctx2.stroke();
      ctx2.restore();
    }
    ctx2.strokeStyle = "rgba(0, 0, 0, 0.26)";
    ctx2.lineWidth = 1;
    ctx2.beginPath();
    ctx2.arc(0, 0, Math.max(1, r - 0.5), 0, TAU);
    ctx2.stroke();
    const hl = ctx2.createRadialGradient(-r * 0.4, -r * 0.45, 0, -r * 0.4, -r * 0.45, r * 0.55);
    hl.addColorStop(0, "rgba(255,255,255,0.32)");
    hl.addColorStop(1, "rgba(255,255,255,0)");
    ctx2.fillStyle = hl;
    ctx2.beginPath();
    ctx2.arc(0, 0, r, 0, TAU);
    ctx2.fill();
    ctx2.restore();
  }
  function drawCorona(r) {
    const tNow = performance.now() / 1e3;
    const spikes = 12;
    ctx2.save();
    ctx2.strokeStyle = "rgba(255, 200, 100, 0.35)";
    ctx2.lineWidth = Math.max(1, r * 0.06);
    for (let i = 0; i < spikes; i++) {
      const a = i / spikes * TAU + Math.sin(tNow + i) * 0.05;
      const len = r * (1.25 + 0.2 * Math.sin(tNow * 2 + i * 1.3));
      ctx2.beginPath();
      ctx2.moveTo(Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05);
      ctx2.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx2.stroke();
    }
    ctx2.restore();
  }
  function drawStarGlow(r, c0, c1, mult) {
    const glow = ctx2.createRadialGradient(0, 0, r * 0.4, 0, 0, r * mult);
    glow.addColorStop(0, "rgba(" + c0 + ",0.55)");
    glow.addColorStop(0.5, "rgba(" + c1 + ",0.22)");
    glow.addColorStop(1, "rgba(" + c1 + ",0)");
    ctx2.fillStyle = glow;
    ctx2.beginPath();
    ctx2.arc(0, 0, r * mult, 0, TAU);
    ctx2.fill();
  }
  function drawFlare(r) {
    const tNow = performance.now() / 1e3;
    ctx2.save();
    ctx2.strokeStyle = "rgba(255, 150, 90, 0.5)";
    ctx2.lineWidth = Math.max(1, r * 0.05);
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * TAU + Math.sin(tNow + i) * 0.1;
      const len = r * (1.2 + 0.15 * Math.sin(tNow * 3 + i));
      ctx2.beginPath();
      ctx2.moveTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
      ctx2.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx2.stroke();
    }
    ctx2.restore();
  }
  function drawProminences(r, rnd) {
    ctx2.strokeStyle = "rgba(210, 235, 255, 0.5)";
    ctx2.lineWidth = r * 0.04;
    for (let i = 0; i < 4; i++) {
      const a = rnd() * TAU;
      ctx2.beginPath();
      ctx2.arc(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7, r * 0.35, a, a + 1.2);
      ctx2.stroke();
    }
  }
  function drawBeams(r) {
    const tNow = performance.now() / 1e3;
    ctx2.save();
    ctx2.rotate(tNow * 3);
    for (let i = 0; i < 2; i++) {
      const a = i * Math.PI;
      const grad = ctx2.createLinearGradient(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, Math.cos(a) * r * 2.2, Math.sin(a) * r * 2.2);
      grad.addColorStop(0, "rgba(190,235,255,0.8)");
      grad.addColorStop(1, "rgba(190,235,255,0)");
      ctx2.strokeStyle = grad;
      ctx2.lineWidth = r * 0.12;
      ctx2.beginPath();
      ctx2.moveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6);
      ctx2.lineTo(Math.cos(a) * r * 2.2, Math.sin(a) * r * 2.2);
      ctx2.stroke();
    }
    ctx2.restore();
  }
  function drawAccretion(r) {
    ctx2.save();
    ctx2.rotate(0.22);
    const g = ctx2.createLinearGradient(-r * 1.5, 0, r * 1.5, 0);
    g.addColorStop(0, "rgba(255,154,90,0.15)");
    g.addColorStop(0.3, "rgba(255,180,90,0.7)");
    g.addColorStop(0.5, "rgba(255,220,140,0.9)");
    g.addColorStop(0.7, "rgba(255,180,90,0.7)");
    g.addColorStop(1, "rgba(255,154,90,0.15)");
    ctx2.strokeStyle = g;
    ctx2.lineWidth = r * 0.26;
    ctx2.beginPath();
    ctx2.ellipse(0, 0, r * 1.35, r * 0.4, 0, 0, TAU);
    ctx2.stroke();
    ctx2.restore();
  }
  function drawCraters(r, rnd, rough) {
    const n = rough ? 7 : 4;
    for (let i = 0; i < n; i++) {
      const ang = rnd() * TAU;
      const dist = rnd() * r * 0.7;
      const cr = r * (0.06 + rnd() * 0.13);
      const cx = Math.cos(ang) * dist;
      const cy = Math.sin(ang) * dist;
      ctx2.fillStyle = "rgba(0,0,0,0.16)";
      ctx2.beginPath();
      ctx2.arc(cx, cy, cr, 0, TAU);
      ctx2.fill();
      ctx2.strokeStyle = "rgba(255,255,255,0.12)";
      ctx2.lineWidth = 1;
      ctx2.beginPath();
      ctx2.arc(cx, cy, cr, 0, TAU);
      ctx2.stroke();
    }
  }
  function drawSwirls(r, rnd) {
    ctx2.strokeStyle = "rgba(255, 244, 210, 0.3)";
    ctx2.lineWidth = r * 0.09;
    for (let i = 0; i < 3; i++) {
      const rad = r * (0.3 + rnd() * 0.55);
      const a0 = rnd() * TAU;
      ctx2.beginPath();
      ctx2.arc(0, 0, rad, a0, a0 + 1.6 + rnd() * 1.5);
      ctx2.stroke();
    }
  }
  function drawContinents(r, rnd) {
    ctx2.fillStyle = "rgba(96, 190, 100, 0.65)";
    for (let i = 0; i < 5; i++) {
      const ang = rnd() * TAU;
      const dist = rnd() * r * 0.55;
      const cx = Math.cos(ang) * dist;
      const cy = Math.sin(ang) * dist;
      const br = r * (0.16 + rnd() * 0.16);
      for (let k = 0; k < 3; k++) {
        ctx2.beginPath();
        ctx2.arc(cx + (rnd() * 2 - 1) * br, cy + (rnd() * 2 - 1) * br, br * (0.6 + rnd() * 0.5), 0, TAU);
        ctx2.fill();
      }
    }
  }
  function drawStripes(r, rnd, spot) {
    const bands = 6;
    for (let i = 0; i < bands; i++) {
      const y = -r + (i + 0.5) * (r * 2 / bands);
      const h = r * 2 / bands * (0.5 + rnd() * 0.4);
      ctx2.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.10)";
      ctx2.fillRect(-r, y - h / 2, r * 2, h);
    }
    if (spot) {
      const sx = rnd() * r * 0.4;
      const sy = rnd() * r * 0.4 - r * 0.1;
      ctx2.fillStyle = "rgba(200, 70, 40, 0.5)";
      ctx2.beginPath();
      ctx2.ellipse(sx, sy, r * 0.16, r * 0.1, 0, 0, TAU);
      ctx2.fill();
    }
  }
  function drawParticles() {
    for (const p of dots) {
      const a = 1 - p.life / p.maxLife;
      ctx2.globalAlpha = a;
      ctx2.fillStyle = p.color;
      ctx2.beginPath();
      ctx2.arc(p.x, p.y, p.size * a, 0, TAU);
      ctx2.fill();
    }
    for (const p of sparks) {
      const a = 1 - p.life / p.maxLife;
      ctx2.globalAlpha = a;
      ctx2.strokeStyle = p.color;
      ctx2.lineWidth = p.width;
      ctx2.beginPath();
      ctx2.moveTo(p.x, p.y);
      ctx2.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
      ctx2.stroke();
    }
    for (const p of rings) {
      const tt = p.life / p.maxLife;
      const a = 1 - tt;
      const rr = p.r0 + (p.r1 - p.r0) * tt;
      ctx2.globalAlpha = a;
      ctx2.strokeStyle = p.color;
      ctx2.lineWidth = p.width * a;
      ctx2.beginPath();
      ctx2.arc(p.x, p.y, rr, 0, TAU);
      ctx2.stroke();
    }
    for (const p of floaters) {
      const tt = p.life / p.maxLife;
      const a = tt < 0.7 ? 1 : 1 - (tt - 0.7) / 0.3;
      const fs = p.size / view.scale;
      ctx2.globalAlpha = a;
      ctx2.font = "bold " + fs + 'px "Segoe UI", Arial, sans-serif';
      ctx2.textAlign = "center";
      ctx2.textBaseline = "middle";
      ctx2.lineWidth = 3 / view.scale;
      ctx2.strokeStyle = "rgba(0,0,0,0.5)";
      ctx2.fillStyle = p.color;
      ctx2.strokeText(p.text, p.x, p.y);
      ctx2.fillText(p.text, p.x, p.y);
    }
    ctx2.globalAlpha = 1;
  }
  function text(str, x, y, size, color, align = "center", bold = false) {
    ctx2.font = (bold ? "bold " : "") + size + 'px "Segoe UI", Arial, sans-serif';
    ctx2.fillStyle = color;
    ctx2.textAlign = align;
    ctx2.textBaseline = "middle";
    ctx2.fillText(str, x, y);
  }
  function panel(x, y, w, h) {
    const g = ctx2.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, "rgba(24, 32, 72, 0.72)");
    g.addColorStop(1, "rgba(14, 20, 48, 0.72)");
    ctx2.fillStyle = g;
    roundRect(x, y, w, h, 12);
    ctx2.fill();
    ctx2.strokeStyle = "rgba(140, 165, 240, 0.3)";
    ctx2.lineWidth = 1.2;
    roundRect(x, y, w, h, 12);
    ctx2.stroke();
    const hg = ctx2.createLinearGradient(x, y, x, y + 20);
    hg.addColorStop(0, "rgba(255,255,255,0.06)");
    hg.addColorStop(1, "rgba(255,255,255,0)");
    ctx2.fillStyle = hg;
    roundRect(x + 1, y + 1, w - 2, 18, 10);
    ctx2.fill();
  }
  function button(id, x, y, w, h, label, sub, opts = {}) {
    buttons.push({ id, x, y, w, h });
    const primary = !!opts.primary;
    const dim = !!opts.dim;
    const hover = !dim && pointer.x >= x && pointer.x <= x + w && pointer.y >= y && pointer.y <= y + h;
    const active = hover && pointer.down;
    ctx2.save();
    ctx2.globalAlpha = dim ? 0.5 : 1;
    const fill = primary ? hover ? "rgba(255, 225, 120, 0.98)" : "rgba(255, 217, 90, 0.92)" : hover ? "rgba(60, 78, 150, 0.9)" : "rgba(42, 56, 120, 0.82)";
    ctx2.fillStyle = fill;
    if (active) roundRect(x + 1, y + 2, w - 2, h - 2, 10);
    else roundRect(x, y, w, h, 10);
    ctx2.fill();
    ctx2.strokeStyle = primary ? "#fff3c0" : hover ? "rgba(180, 200, 255, 0.7)" : "rgba(150, 175, 255, 0.45)";
    ctx2.lineWidth = hover ? 2 : 1.4;
    if (active) roundRect(x + 1, y + 2, w - 2, h - 2, 10);
    else roundRect(x, y, w, h, 10);
    ctx2.stroke();
    const fc = primary ? "#2a2408" : "#eef1ff";
    if (sub) {
      text(label, x + w / 2, y + h * 0.34, Math.max(12, Math.round(h * 0.34)), fc, "center", true);
      text(sub, x + w / 2, y + h * 0.72, Math.max(9, Math.round(h * 0.22)), primary ? "#4a3c10" : COLORS.textDim, "center");
    } else {
      text(label, x + w / 2, y + h / 2, Math.max(12, Math.round(h * 0.36)), fc, "center", true);
    }
    ctx2.restore();
  }
  function drawHUD(game2) {
    if (isDesktop) drawDesktopHUD(game2);
    else drawMobileHUD(game2);
  }
  function drawLevelInfo(game2, x, y, w) {
    const lvl = LEVELS[game2.levelIdx];
    const lang2 = getLang();
    text(t("levelLabel") + " " + lvl.id + " \xB7 " + levelName(lvl, lang2), x + w / 2, y, 13, COLORS.accent, "center", true);
    const next = nextThreshold(game2.score);
    if (next != null) {
      const frac = clamp((game2.score - lvl.threshold) / (next - lvl.threshold), 0, 1);
      const by = y + 16;
      ctx2.fillStyle = "rgba(255,255,255,0.12)";
      roundRect(x, by, w, 8, 4);
      ctx2.fill();
      if (frac > 0.01) {
        ctx2.fillStyle = COLORS.accent;
        roundRect(x, by, Math.max(6, w * frac), 8, 4);
        ctx2.fill();
      }
      text(t("nextLevel") + " " + next, x + w / 2, by + 15, 10, COLORS.textDim, "center");
    }
  }
  function drawDesktopHUD(game2) {
    const sp = layout.sidePanel;
    panel(12, 12, sp - 12, cssH - 24);
    const cx = 12 + (sp - 12) / 2;
    text(t("title"), cx, 40, 20, COLORS.text, "center", true);
    text(t("tagline"), cx, 62, 11, COLORS.textDim, "center");
    text(t("score"), cx, 102, 13, COLORS.textDim, "center");
    text(String(Math.round(game2.displayScore)), cx, 136, 38, COLORS.text, "center", true);
    text(t("best"), cx, 176, 12, COLORS.textDim, "center");
    text(String(game2.getBest()), cx, 200, 22, COLORS.accent, "center", true);
    drawLevelInfo(game2, 22, 234, sp - 34);
    const bw = (sp - 36) / 2;
    const by = cssH - 24 - 12 - 46;
    if (game2.phase === Phase.PLAYING) {
      button("pause", 18, by, bw, 46, game2.paused ? "\u25B6" : "\u23F8", t("pause"));
    } else {
      button("pause", 18, by, bw, 46, "\u23F8", t("pause"), { dim: true });
    }
    button("sound", 18 + bw + 8, by, bw, 46, game2.soundOn ? "\u{1F50A}" : "\u{1F507}", t("sound"));
    const px = cssW - sp;
    const pw = sp - 12;
    panel(px, 12, pw, cssH - 24);
    const rcx = px + pw / 2;
    text(t("next"), rcx, 40, 13, COLORS.textDim, "center");
    const nxt = game2.queue[1] || { kind: "planet", level: 0 };
    if (nxt.kind === "special") drawSpecialBody(rcx, 82, nxt.special, 22);
    else drawPlanetBody(rcx, 82, nxt.level, 22, 3e3 + nxt.level);
    text(t("chain"), rcx, 132, 13, COLORS.textDim, "center");
    drawChain(rcx, 152, game2);
    const bbx = px + 18;
    const bbw = pw - 36;
    const shakeFree = game2.freeShakeUsed < GAME.shakeFreeUses;
    button("shake", bbx, cssH - 24 - 12 - 44 - 8 - 44, bbw, 44, t("bonusShake"), shakeFree ? t("free") : t("ad"), { dim: game2.phase !== Phase.PLAYING });
    button("removeSmall", bbx, cssH - 24 - 12 - 44, bbw, 44, t("bonusRemoveSmall"), t("ad"), { dim: game2.phase !== Phase.PLAYING });
  }
  function drawChain(cx, topY, game2) {
    let y = topY;
    const itemH = 18;
    for (let lvl = 0; lvl <= MAX_LEVEL; lvl++) {
      const reached = lvl <= game2.maxLevel;
      const isGoal = lvl === MAX_LEVEL;
      const r = 3.5 + lvl * 0.6;
      ctx2.globalAlpha = reached ? 1 : 0.32;
      drawPlanetBody(cx, y + r, lvl, r, 5e3 + lvl);
      ctx2.globalAlpha = 1;
      if (isGoal && reached) {
        const p = 0.5 + 0.5 * Math.sin(performance.now() / 1e3 * 6);
        ctx2.strokeStyle = "rgba(255,223,102," + (0.4 + 0.5 * p) + ")";
        ctx2.lineWidth = 2;
        ctx2.beginPath();
        ctx2.arc(cx, y + r, r + 4, 0, TAU);
        ctx2.stroke();
      }
      y += itemH;
    }
  }
  function drawMobileHUD(game2) {
    const tb = layout.topBar;
    const bb = layout.bottomBar;
    panel(8, 8, cssW - 16, tb - 12);
    const cy = 8 + (tb - 12) / 2;
    text(t("score"), 22, cy - 10, 10, COLORS.textDim, "left");
    text(String(Math.round(game2.displayScore)), 22, cy + 9, 22, COLORS.text, "left", true);
    text(t("best") + " " + game2.getBest(), cssW - 96, cy, 11, COLORS.accent, "right", true);
    const nxt = game2.queue[1] || { kind: "planet", level: 0 };
    if (nxt.kind === "special") drawSpecialBody(cssW / 2 + 20, cy, nxt.special, 13);
    else drawPlanetBody(cssW / 2 + 20, cy, nxt.level, 13, 3e3 + nxt.level);
    if (game2.phase === Phase.PLAYING) button("pause", cssW - 88, 16, 36, 36, game2.paused ? "\u25B6" : "\u23F8");
    else button("pause", cssW - 88, 16, 36, 36, "\u23F8", null, { dim: true });
    button("sound", cssW - 46, 16, 36, 36, game2.soundOn ? "\u{1F50A}" : "\u{1F507}");
    drawLevelInfo(game2, 12, tb + 12, cssW - 24);
    const by = cssH - bb + 8;
    const bh = bb - 20;
    const gap = 10;
    const bw = (cssW - 16 - 16 - gap) / 2;
    panel(8, by, cssW - 16, bh);
    const shakeFree = game2.freeShakeUsed < GAME.shakeFreeUses;
    button("shake", 20, by + (bh - 48) / 2, bw, 48, t("bonusShake"), shakeFree ? t("free") : t("ad"), { dim: game2.phase !== Phase.PLAYING });
    button("removeSmall", 20 + bw + gap, by + (bh - 48) / 2, bw, 48, t("bonusRemoveSmall"), t("ad"), { dim: game2.phase !== Phase.PLAYING });
  }
  function drawUI(game2) {
    drawFeverGlow(game2);
    drawHUD(game2);
    drawFever(game2);
    drawQuests(game2);
    if (game2.phase === Phase.MENU) drawMenu(game2);
    else if (game2.phase === Phase.GAME_OVER) drawGameOver(game2);
    else if (game2.paused) drawPauseOverlay(game2);
    drawDanger(game2);
    drawLevelBanner(game2);
    drawEventIndicator(game2);
    drawToasts(game2);
  }
  function overlay(alpha) {
    ctx2.fillStyle = "rgba(5, 8, 22, " + alpha + ")";
    ctx2.fillRect(0, 0, cssW, cssH);
  }
  function drawMenu(game2) {
    overlay(0.55);
    const cx = cssW / 2;
    const cy = cssH / 2;
    drawPlanetBody(cx, cy - 130, MAX_LEVEL, 58, 777);
    text(t("title"), cx, cy + 8, 40, COLORS.text, "center", true);
    text(t("tagline"), cx, cy + 48, 16, COLORS.textDim, "center");
    if (game2.getBest() > 0) text(t("best") + ": " + game2.getBest(), cx, cy + 82, 18, COLORS.accent, "center", true);
    button("play", cx - 110, cy + 116, 220, 56, t("play"), null, { primary: true });
    const mode = game2.getMode();
    button("mode", cx - 110, cy + 182, 220, 46, t("difficulty") + ": " + (game2.lang === "en" ? mode.nameEn : mode.nameRu), null);
  }
  function drawGameOver(game2) {
    overlay(0.62);
    const cx = cssW / 2;
    const cy = cssH / 2;
    text(t("gameOver"), cx, cy - 140, 36, COLORS.danger, "center", true);
    text(t("score"), cx, cy - 100, 14, COLORS.textDim, "center");
    text(String(Math.round(game2.displayScore)), cx, cy - 60, 54, COLORS.text, "center", true);
    text(t("best") + ": " + game2.getBest(), cx, cy - 16, 20, COLORS.accent, "center", true);
    if (game2.newBest) {
      const p = 0.5 + 0.5 * Math.sin(performance.now() / 1e3 * 8);
      ctx2.globalAlpha = 0.7 + 0.3 * p;
      text("\u2605 " + t("newBest"), cx, cy + 14, 18, "#ffdf66", "center", true);
      ctx2.globalAlpha = 1;
    }
    const ready = game2.canRestart();
    button("restart", cx - 110, cy + 54, 220, 56, t("restart"), null, { primary: true, dim: !ready });
  }
  function drawPauseOverlay(game2) {
    overlay(0.62);
    const cx = cssW / 2;
    const cy = cssH / 2;
    const w = Math.min(360, cssW - 40);
    const h = Math.min(400, cssH - 60);
    const x = cx - w / 2;
    const y = cy - h / 2;
    panel(x, y, w, h);
    text(t("paused"), cx, y + 44, 30, COLORS.text, "center", true);
    const lvl = LEVELS[game2.levelIdx];
    text(t("score") + ": " + Math.round(game2.displayScore), cx, y + 96, 18, COLORS.text, "center", true);
    text(t("levelLabel") + " " + lvl.id + " \xB7 " + levelName(lvl, getLang()), cx, y + 124, 14, COLORS.accent, "center", true);
    text(t("best") + ": " + game2.getBest(), cx, y + 150, 15, COLORS.textDim, "center", true);
    const bw = w - 48;
    const bx = x + 24;
    button("resume", bx, y + 176, bw, 44, t("resume"), null, { primary: true });
    button("pauseRestart", bx, y + 228, bw, 44, t("restart"));
    button("pauseMenu", bx, y + 280, bw, 44, t("mainMenu"));
    const hw = (bw - 10) / 2;
    button("sound", bx, y + 336, hw, 40, game2.soundOn ? "\u{1F50A}" : "\u{1F507}", t("sound"));
    button("pauseLang", bx + hw + 10, y + 336, hw, 40, game2.lang === "ru" ? "EN" : "RU", t("language"));
  }
  function drawDanger(game2) {
    if (game2.phase !== Phase.PLAYING || !game2.world.danger) return;
    const frac = clamp(game2.world.lossTimer / WORLD.lossTime, 0, 1);
    const y = isDesktop ? 30 : layout.topBar + 28;
    text("\u26A0 " + t("danger"), cssW / 2, y, 20, COLORS.danger, "center", true);
    const bw = Math.min(240, cssW * 0.5);
    const bx = cssW / 2 - bw / 2;
    ctx2.fillStyle = "rgba(255,255,255,0.16)";
    roundRect(bx, y + 18, bw, 8, 4);
    ctx2.fill();
    if (frac > 0.01) {
      ctx2.fillStyle = COLORS.danger;
      roundRect(bx, y + 18, bw * frac, 8, 4);
      ctx2.fill();
    }
  }
  function drawLevelBanner(game2) {
    if (game2.bannerTimer <= 0) return;
    const lvl = LEVELS[game2.levelIdx];
    const total = 2.6;
    const elapsed = total - game2.bannerTimer;
    let alpha = 1;
    if (elapsed < 0.25) alpha = elapsed / 0.25;
    else if (game2.bannerTimer < 0.5) alpha = game2.bannerTimer / 0.5;
    const cx = cssW / 2;
    const y = cssH / 2 - 80;
    ctx2.globalAlpha = Math.max(0, alpha);
    text(t("levelUp", { n: lvl.id }), cx, y, 40, COLORS.accent, "center", true);
    text(levelName(lvl, getLang()), cx, y + 34, 22, COLORS.text, "center", true);
    ctx2.globalAlpha = 1;
  }
  function drawEventIndicator(game2) {
    if (game2.eventWarnTimer > 0 && game2.eventType) {
      const name = eventName(game2.eventType, getLang());
      drawPill(t("eventIncoming", { name }), COLORS.danger);
    } else if (game2.eventType) {
      const name = eventName(game2.eventType, getLang());
      drawPill(t("modifier", { name }), COLORS.accent);
    }
  }
  function drawPill(label, color) {
    const w = Math.min(cssW * 0.6, 320);
    const x = cssW / 2 - w / 2;
    const y = isDesktop ? 8 : layout.topBar + 50;
    ctx2.fillStyle = "rgba(10, 14, 32, 0.72)";
    roundRect(x, y, w, 30, 15);
    ctx2.fill();
    ctx2.strokeStyle = color;
    ctx2.lineWidth = 1.5;
    roundRect(x, y, w, 30, 15);
    ctx2.stroke();
    text(label, cssW / 2, y + 15, 14, color, "center", true);
  }
  function drawTheme(theme, accent) {
    const tNow = performance.now() / 1e3;
    ctx2.save();
    if (theme === "pulsar") {
      const px = cssW * 0.82, py = cssH * 0.2;
      const beam = 0.5 + 0.5 * Math.sin(tNow * 4);
      ctx2.save();
      ctx2.translate(px, py);
      ctx2.rotate(tNow * 0.8);
      const g = ctx2.createRadialGradient(0, 0, 0, 0, 0, 90);
      g.addColorStop(0, "rgba(224, 106, 255, " + (0.5 + 0.3 * beam) + ")");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx2.fillStyle = g;
      ctx2.beginPath();
      ctx2.arc(0, 0, 90, 0, TAU);
      ctx2.fill();
      ctx2.strokeStyle = "rgba(255,255,255,0.5)";
      ctx2.lineWidth = 2;
      ctx2.beginPath();
      ctx2.moveTo(-70, 0);
      ctx2.lineTo(70, 0);
      ctx2.stroke();
      ctx2.beginPath();
      ctx2.moveTo(0, -70);
      ctx2.lineTo(0, 70);
      ctx2.stroke();
      ctx2.restore();
    } else if (theme === "ring") {
      ctx2.translate(cssW * 0.2, cssH * 0.75);
      ctx2.rotate(-0.3);
      ctx2.strokeStyle = "rgba(255, 217, 106, 0.3)";
      ctx2.lineWidth = 18;
      ctx2.beginPath();
      ctx2.ellipse(0, 0, 260, 90, 0, 0, TAU);
      ctx2.stroke();
      ctx2.strokeStyle = "rgba(255, 217, 106, 0.16)";
      ctx2.lineWidth = 30;
      ctx2.beginPath();
      ctx2.ellipse(0, 0, 300, 110, 0, 0, TAU);
      ctx2.stroke();
    } else if (theme === "binary") {
      const a = 0.5 + 0.5 * Math.sin(tNow);
      ctx2.fillStyle = "rgba(255, 154, 90, " + (0.5 + 0.2 * a) + ")";
      ctx2.beginPath();
      ctx2.arc(cssW * 0.25, cssH * 0.3, 46, 0, TAU);
      ctx2.fill();
      ctx2.fillStyle = "rgba(255, 210, 130, " + (0.5 + 0.2 * (1 - a)) + ")";
      ctx2.beginPath();
      ctx2.arc(cssW * 0.28, cssH * 0.3, 34, 0, TAU);
      ctx2.fill();
    } else if (theme === "blackhole") {
      const px = cssW * 0.8, py = cssH * 0.25;
      const g = ctx2.createRadialGradient(px, py, 0, px, py, 110);
      g.addColorStop(0, "#000");
      g.addColorStop(0.4, "rgba(255, 90, 106, 0.35)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx2.fillStyle = g;
      ctx2.beginPath();
      ctx2.arc(px, py, 110, 0, TAU);
      ctx2.fill();
    } else if (theme === "quantum") {
      for (let i = 0; i < 18; i++) {
        const px = (i * 0.37 + tNow * 0.02) % 1 * cssW;
        const py = (i * 0.61 + tNow * 0.03) % 1 * cssH;
        ctx2.fillStyle = "rgba(74, 255, 208, 0.5)";
        ctx2.beginPath();
        ctx2.arc(px, py, 1.5 + i % 3, 0, TAU);
        ctx2.fill();
      }
    } else if (theme === "ice") {
      for (let i = 0; i < 14; i++) {
        const px = (i * 0.29 + tNow * 8e-3) % 1 * cssW;
        const py = (i * 0.53 + tNow * 0.012) % 1 * cssH;
        ctx2.strokeStyle = "rgba(200, 242, 255, 0.5)";
        ctx2.lineWidth = 1;
        const s = 3 + i % 4;
        ctx2.beginPath();
        ctx2.moveTo(px, py - s);
        ctx2.lineTo(px, py + s);
        ctx2.moveTo(px - s, py);
        ctx2.lineTo(px + s, py);
        ctx2.moveTo(px - s * 0.7, py - s * 0.7);
        ctx2.lineTo(px + s * 0.7, py + s * 0.7);
        ctx2.moveTo(px + s * 0.7, py - s * 0.7);
        ctx2.lineTo(px - s * 0.7, py + s * 0.7);
        ctx2.stroke();
      }
    } else if (theme === "asteroids") {
      for (let i = 0; i < 12; i++) {
        const px = (i * 0.43 + tNow * 0.015) % 1 * cssW;
        const py = (i * 0.71 + tNow * 0.01) % 1 * cssH;
        ctx2.fillStyle = "rgba(176, 122, 217, 0.35)";
        ctx2.beginPath();
        ctx2.arc(px, py, 3 + i % 5, 0, TAU);
        ctx2.fill();
      }
    } else if (theme === "void") {
      for (let i = 0; i < 6; i++) {
        const py = (i * 0.19 + tNow * 0.01) % 1 * cssH;
        const a = 0.08 + 0.05 * Math.sin(tNow + i);
        const g = ctx2.createLinearGradient(0, py, cssW, py + 60);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(0.5, "rgba(154, 106, 255, " + a + ")");
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx2.fillStyle = g;
        ctx2.fillRect(0, py, cssW, 60);
      }
    } else {
      const g = ctx2.createLinearGradient(0, 0, cssW, 0);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(0.3, "rgba(74, 144, 217, " + (0.06 + 0.03 * Math.sin(tNow)) + ")");
      g.addColorStop(0.7, "rgba(0,0,0,0)");
      g.addColorStop(1, "rgba(74, 144, 217, 0.04)");
      ctx2.fillStyle = g;
      ctx2.fillRect(0, 0, cssW, 60);
    }
    ctx2.restore();
  }
  function drawSpecialBody(x, y, type, r) {
    const tNow = performance.now() / 1e3;
    ctx2.save();
    ctx2.translate(x, y);
    if (type === "joker") {
      const tail = ctx2.createLinearGradient(0, 0, -r * 3, r * 2);
      tail.addColorStop(0, "rgba(183, 255, 208, 0.8)");
      tail.addColorStop(1, "rgba(183, 255, 208, 0)");
      ctx2.strokeStyle = tail;
      ctx2.lineWidth = r * 0.7;
      ctx2.beginPath();
      ctx2.moveTo(0, 0);
      ctx2.lineTo(-r * 3, r * 2);
      ctx2.stroke();
      const g = ctx2.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      g.addColorStop(0, "#eafff2");
      g.addColorStop(0.5, "#7fffc0");
      g.addColorStop(1, "#2e9e63");
      ctx2.fillStyle = g;
      ctx2.beginPath();
      ctx2.arc(0, 0, r, 0, TAU);
      ctx2.fill();
      const p = 0.5 + 0.5 * Math.sin(tNow * 6);
      ctx2.strokeStyle = "rgba(255,255,255," + (0.4 + 0.3 * p) + ")";
      ctx2.lineWidth = 1.5;
      ctx2.beginPath();
      ctx2.arc(0, 0, r + 2, 0, TAU);
      ctx2.stroke();
    } else if (type === "blackhole") {
      const glow = ctx2.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 2.2);
      glow.addColorStop(0, "rgba(154, 106, 255, 0.5)");
      glow.addColorStop(0.6, "rgba(90, 40, 160, 0.2)");
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx2.fillStyle = glow;
      ctx2.beginPath();
      ctx2.arc(0, 0, r * 2.2, 0, TAU);
      ctx2.fill();
      const disc = ctx2.createRadialGradient(0, 0, 0, 0, 0, r * 1.6);
      disc.addColorStop(0, "#05030a");
      disc.addColorStop(0.55, "#120a22");
      disc.addColorStop(0.75, "rgba(154, 106, 255, 0.7)");
      disc.addColorStop(1, "rgba(0,0,0,0)");
      ctx2.fillStyle = disc;
      ctx2.beginPath();
      ctx2.arc(0, 0, r * 1.6, 0, TAU);
      ctx2.fill();
      ctx2.fillStyle = "#000";
      ctx2.beginPath();
      ctx2.arc(0, 0, r * 0.7, 0, TAU);
      ctx2.fill();
    }
    ctx2.restore();
  }
  function drawFeverGlow(game2) {
    if (!game2.feverActive) return;
    const p = 0.5 + 0.5 * Math.sin(performance.now() / 1e3 * 10);
    const grad = ctx2.createRadialGradient(cssW / 2, cssH / 2, Math.min(cssW, cssH) * 0.3, cssW / 2, cssH / 2, Math.max(cssW, cssH) * 0.7);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, "rgba(255, 200, 60, " + (0.1 + 0.06 * p) + ")");
    ctx2.fillStyle = grad;
    ctx2.fillRect(0, 0, cssW, cssH);
  }
  function drawFever(game2) {
    if (game2.phase !== Phase.PLAYING && game2.phase !== Phase.GAME_OVER) return;
    const x = isDesktop ? 22 : 12;
    const y = isDesktop ? 296 : layout.topBar + 46;
    const w = isDesktop ? layout.sidePanel - 34 : cssW - 24;
    const frac = clamp(game2.feverMeter / FEVER.meterMax, 0, 1);
    ctx2.fillStyle = "rgba(255,255,255,0.12)";
    roundRect(x, y, w, 8, 4);
    ctx2.fill();
    if (game2.feverActive) {
      const p = 0.5 + 0.5 * Math.sin(performance.now() / 1e3 * 8);
      ctx2.fillStyle = "rgba(255, 223, 102, " + (0.6 + 0.4 * p) + ")";
      roundRect(x, y, Math.max(6, w * clamp(game2.feverTimeLeft / FEVER.duration, 0, 1)), 8, 4);
      ctx2.fill();
      text(t("fever"), x + w / 2, y - 12, 17, "#ffdf66", "center", true);
    } else if (frac > 0.01) {
      ctx2.fillStyle = "rgba(255, 223, 102, 0.8)";
      roundRect(x, y, Math.max(6, w * frac), 8, 4);
      ctx2.fill();
    }
  }
  function drawQuests(game2) {
    if (game2.phase !== Phase.PLAYING || !game2.quests.length) return;
    if (isDesktop) {
      const x = 18;
      const w = layout.sidePanel - 24;
      let y = 330;
      text(t("quests"), x + w / 2, y, 12, COLORS.textDim, "center", true);
      y += 18;
      for (const q of game2.quests) {
        const name = game2.lang === "en" ? q.def.en : q.def.ru;
        const col = q.done ? "#7fd17f" : COLORS.text;
        text((q.done ? "\u2713 " : "\u25CB ") + name, x + 10, y, 11, col, "left");
        if (!q.done) text(q.progress + "/" + q.def.target, x + w - 10, y, 11, COLORS.textDim, "right");
        y += 17;
      }
    } else {
      const done = game2.quests.filter((q) => q.done).length;
      text(t("quests") + ": " + done + "/" + game2.quests.length, cssW / 2, layout.topBar + 66, 11, COLORS.textDim, "center");
    }
  }
  function drawToasts(game2) {
    const y0 = isDesktop ? 44 : layout.topBar + 86;
    let i = 0;
    for (const toast of game2.toasts) {
      const a = Math.min(1, toast.time / 0.5);
      ctx2.globalAlpha = Math.max(0, a);
      const w = Math.min(cssW * 0.7, 360);
      const x = cssW / 2 - w / 2;
      const y = y0 + i * 34;
      ctx2.fillStyle = "rgba(10, 14, 32, 0.82)";
      roundRect(x, y, w, 28, 14);
      ctx2.fill();
      ctx2.strokeStyle = toast.color;
      ctx2.lineWidth = 1.5;
      roundRect(x, y, w, 28, 14);
      ctx2.stroke();
      text(toast.text, cssW / 2, y + 14, 14, toast.color, "center", true);
      i++;
    }
    ctx2.globalAlpha = 1;
  }

  // src/input.js
  function attachInput(canvas3, handlers) {
    let touchId = null;
    function onPointerDown(e) {
      e.preventDefault();
      if (typeof handlers.pointerDown === "function") handlers.pointerDown();
      if (e.pointerType === "mouse") {
        if (typeof handlers.aim === "function") handlers.aim(e.clientX, e.clientY);
        if (typeof handlers.drop === "function") handlers.drop(e.clientX, e.clientY);
      } else {
        touchId = e.pointerId;
        try {
          canvas3.setPointerCapture(e.pointerId);
        } catch (err) {
        }
        if (typeof handlers.aim === "function") handlers.aim(e.clientX, e.clientY);
      }
    }
    function onPointerMove(e) {
      if (e.pointerType === "mouse") {
        if (typeof handlers.aim === "function") handlers.aim(e.clientX, e.clientY);
      } else if (touchId === e.pointerId) {
        if (typeof handlers.aim === "function") handlers.aim(e.clientX, e.clientY);
      }
    }
    function onPointerUp(e) {
      if (e.pointerType === "mouse") return;
      if (touchId === e.pointerId) {
        touchId = null;
        try {
          canvas3.releasePointerCapture(e.pointerId);
        } catch (err) {
        }
        if (typeof handlers.drop === "function") handlers.drop(e.clientX, e.clientY);
      }
    }
    function onPointerCancel(e) {
      if (touchId === e.pointerId) {
        touchId = null;
        try {
          canvas3.releasePointerCapture(e.pointerId);
        } catch (err) {
        }
      }
    }
    function onContextMenu(e) {
      e.preventDefault();
    }
    canvas3.addEventListener("pointerdown", onPointerDown, { passive: false });
    canvas3.addEventListener("pointermove", onPointerMove);
    canvas3.addEventListener("pointerup", onPointerUp);
    canvas3.addEventListener("pointercancel", onPointerCancel);
    canvas3.addEventListener("contextmenu", onContextMenu);
  }

  // src/main.js
  var canvas2 = document.getElementById("game");
  init(canvas2);
  var game = createGame();
  function onResize() {
    resize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener("resize", onResize);
  onResize();
  function handleTap(sx, sy) {
    unlock();
    const btn = hitButton(sx, sy);
    if (btn) {
      handleButton(btn);
      return;
    }
    if (game.phase === Phase.MENU) {
      game.startGame();
    } else if (game.phase === Phase.GAME_OVER) {
      if (game.canRestart()) game.restart();
    } else if (game.phase === Phase.PLAYING && !game.paused) {
      const w = screenToWorld(sx, sy);
      game.aimX = w.x;
      game.drop(w.x);
    }
  }
  async function handleButton(id) {
    switch (id) {
      case "play":
        game.startGame();
        break;
      case "restart":
        if (game.canRestart()) await game.restart();
        break;
      case "shake":
        unlock();
        game.shake();
        break;
      case "removeSmall":
        unlock();
        game.removeSmall();
        break;
      case "sound":
        unlock();
        game.toggleSound();
        playClick();
        break;
      case "pause":
        game.togglePause();
        break;
      case "resume":
        game.resume();
        break;
      case "pauseRestart":
        playClick();
        game.startGame();
        break;
      case "pauseMenu":
        playClick();
        game.goToMenu();
        break;
      case "pauseLang":
        game.setLanguage(game.lang === "ru" ? "en" : "ru");
        break;
      case "mode":
        unlock();
        game.toggleMode();
        playClick();
        break;
      default:
        break;
    }
  }
  attachInput(canvas2, {
    pointerDown() {
      unlock();
      setPointerDown(true);
    },
    aim(sx, sy) {
      setPointer(sx, sy);
      const w = screenToWorld(sx, sy);
      game.aimX = w.x;
    },
    drop(sx, sy) {
      setPointerDown(false);
      handleTap(sx, sy);
    }
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" || e.key === "P" || e.key === "p" || e.key === "\u0437" || e.key === "\u0417") {
      e.preventDefault();
      game.togglePause();
    }
  });
  onPause(() => {
    game.autoPause = true;
  });
  onResume(() => {
    game.autoPause = false;
  });
  var lastTime = performance.now();
  function loop(nowMs) {
    requestAnimationFrame(loop);
    const dt = Math.min((nowMs - lastTime) / 1e3, 0.05);
    lastTime = nowMs;
    game.update(dt);
    render(game);
  }
  requestAnimationFrame(loop);
  async function boot() {
    await initSDK();
    setLang(detectLang());
    game.environment = getEnvironment();
    const data = await loadData();
    if (data.lang) setLang(data.lang);
    game.lang = getLang();
    game.best = Number(data.best) || 0;
    game.bestHardcore = Number(data.bestHardcore) || 0;
    if (data.mode) game.modeId = data.mode;
    game.setSound(data.sound !== false);
    game.phase = Phase.MENU;
    loadingReady();
    const loading = document.getElementById("loading");
    if (loading) loading.classList.add("hidden");
  }
  boot();
  window.__PDM__ = { game, render: render_exports };
})();
