// config.js — все константы, баланс и параметры игры Planet Drop Merge.
// Мир задаётся в "мировых" координатах (world units) и масштабируется на экран.

export const MAX_LEVEL = 10; // 11 уровней: 0..10 (астероид -> Солнце)

// --- Уровни планет -------------------------------------------------------
// type: asteroid|moon|rocky|atmo|earth|ice|gas|ringed|star
export const PLANETS = [
  { nameRu: 'Астероид',  nameEn: 'Asteroid', radius: 9,    colors: ['#8f8f8f', '#5b5b5b'], accent: '#c7c7c7', type: 'asteroid' },
  { nameRu: 'Луна',      nameEn: 'Moon',     radius: 11,   colors: ['#d6d6d6', '#8f8f8f'], accent: '#efefef', type: 'moon' },
  { nameRu: 'Меркурий',  nameEn: 'Mercury',  radius: 13.5, colors: ['#a89a8a', '#6e6150'], accent: '#c8b9a6', type: 'rocky' },
  { nameRu: 'Марс',      nameEn: 'Mars',     radius: 16.5, colors: ['#e0704a', '#9a3c22'], accent: '#f2a57f', type: 'rocky' },
  { nameRu: 'Венера',    nameEn: 'Venus',    radius: 20,   colors: ['#ecd27c', '#c0963a'], accent: '#f7e7b0', type: 'atmo' },
  { nameRu: 'Земля',     nameEn: 'Earth',    radius: 24,   colors: ['#4f96e0', '#22559b'], accent: '#7fd17f', type: 'earth' },
  { nameRu: 'Нептун',    nameEn: 'Neptune',  radius: 29,   colors: ['#5c7fe0', '#2b3f9b'], accent: '#9fb6f0', type: 'ice' },
  { nameRu: 'Уран',      nameEn: 'Uranus',   radius: 34,   colors: ['#6fd8d8', '#3796a0'], accent: '#c0f0f0', type: 'ice' },
  { nameRu: 'Сатурн',    nameEn: 'Saturn',   radius: 40,   colors: ['#ecd08a', '#c0964a'], accent: '#f7e7b0', type: 'ringed' },
  { nameRu: 'Юпитер',    nameEn: 'Jupiter',  radius: 47,   colors: ['#d9a06a', '#a86a3e'], accent: '#f2c9a0', type: 'gas' },
  { nameRu: 'Солнце',    nameEn: 'Sun',      radius: 55,   colors: ['#ffdf66', '#ff8c2e'], accent: '#fff3b0', type: 'star' },
];

export const radiusOf = (level) => PLANETS[Math.min(level, MAX_LEVEL)].radius;

// --- Мир / стакан --------------------------------------------------------
export const WORLD = {
  width: 340,          // внутренняя ширина стакана
  height: 620,         // внутренняя высота стакана
  wall: 10,            // толщина стенок (визуальная + коллизии)
  spawnY: -80,         // Y-координата точки сброса (над стаканом)
  lossLineY: 60,       // красная линия проигрыша (внутри стакана, сверху)
  lossTime: 2.0,       // секунд, сколько планета может держаться выше линии
};

// --- Физика --------------------------------------------------------------
export const PHYSICS = {
  gravity: 1500,       // px/s^2
  fixedDt: 1 / 120,    // шаг sub-stepping
  maxDt: 0.05,         // clamp dt
  solverIterations: 8, // итераций position-based солвера
  restitution: 0.12,   // упругость при столкновении
  velocityDamping: 0.9985, // затухание скорости за шаг (вязкость)
  sleepEpsilon: 2.0,   // порог скорости для "сна" (px/s)
  contactBias: 0.0,    // запас на проникновение
};

// --- Скоринг -------------------------------------------------------------
// Очки за создание планеты нового уровня (индекс = новый уровень).
export const SCORE_TABLE = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048];
export const SUPERNOVA_SCORE = 4096; // слияние двух Солнц
export const COMBO_WINDOW = 1.5;      // окно для наращивания комбо, сек

// --- Очередь сброса ------------------------------------------------------
// Веса появления уровней 0..4 (сумма ~100).
export const SPAWN_WEIGHTS = [30, 25, 20, 15, 10];

// --- Геймплей ------------------------------------------------------------
export const GAME = {
  dropCooldown: 0.45,          // минимальный интервал между сбросами, сек
  shakeFreeUses: 1,            // бесплатных "встряхиваний" за раунд
  shakePower: 900,             // сила импульса при встряхивании
  removeSmallMaxLevel: 1,      // "убрать мелочь" удаляет уровни <= этого
  interstitialCooldown: 150,   // кулдаун межстраничной рекламы, сек (2.5 мин)
  eventMinInterval: 22,        // мин. интервал между космическими событиями, сек
  eventMaxInterval: 30,        // макс. интервал между космическими событиями, сек
  eventDuration: 5,            // длительность активного события, сек
  eventWarn: 1.5,              // длительность предупреждения о событии, сек
};

// --- Палитра UI ----------------------------------------------------------
export const COLORS = {
  bgTop: '#070a1a',
  bgBottom: '#101633',
  panel: 'rgba(20, 26, 58, 0.82)',
  panelBorder: 'rgba(120, 140, 220, 0.35)',
  text: '#eef1ff',
  textDim: '#9aa4d0',
  accent: '#ffd95a',
  danger: '#ff4d5e',
  glass: 'rgba(140, 170, 240, 0.16)',
  glassEdge: '#5f7bd6',
  aim: '#7fd0ff',
};

// --- Утилиты -------------------------------------------------------------
export const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);

export function scoreForNewLevel(newLevel) {
  if (newLevel > MAX_LEVEL) return SUPERNOVA_SCORE;
  return SCORE_TABLE[newLevel] ?? SUPERNOVA_SCORE;
}
