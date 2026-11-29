// config.js — все константы, баланс и параметры игры Planet Drop Merge.
// Мир задаётся в "мировых" координатах (world units) и масштабируется на экран.

export const MAX_LEVEL = 15; // 16 уровней: 0..15 (Метеорит -> Чёрная дыра)

// --- Уровни планет -------------------------------------------------------
// type: asteroid|moon|rocky|atmo|earth|ice|gas|ringed|redDwarf|star|blueGiant|neutron|blackhole
export const PLANETS = [
  { nameRu: 'Метеорит',     nameEn: 'Meteorite',   radius: 8,    colors: ['#7a6a5a', '#4a3e34'], accent: '#b09a88', type: 'asteroid' },
  { nameRu: 'Астероид',     nameEn: 'Asteroid',    radius: 10,   colors: ['#8f8f8f', '#5b5b5b'], accent: '#c7c7c7', type: 'asteroid' },
  { nameRu: 'Луна',         nameEn: 'Moon',        radius: 12,   colors: ['#d6d6d6', '#8f8f8f'], accent: '#efefef', type: 'moon' },
  { nameRu: 'Меркурий',     nameEn: 'Mercury',     radius: 14.5, colors: ['#a89a8a', '#6e6150'], accent: '#c8b9a6', type: 'rocky' },
  { nameRu: 'Марс',         nameEn: 'Mars',        radius: 17,   colors: ['#e0704a', '#9a3c22'], accent: '#f2a57f', type: 'rocky' },
  { nameRu: 'Венера',       nameEn: 'Venus',       radius: 20,   colors: ['#ecd27c', '#c0963a'], accent: '#f7e7b0', type: 'atmo' },
  { nameRu: 'Земля',        nameEn: 'Earth',       radius: 23.5, colors: ['#4f96e0', '#22559b'], accent: '#7fd17f', type: 'earth' },
  { nameRu: 'Нептун',       nameEn: 'Neptune',     radius: 27,   colors: ['#5c7fe0', '#2b3f9b'], accent: '#9fb6f0', type: 'ice' },
  { nameRu: 'Уран',         nameEn: 'Uranus',      radius: 30.5, colors: ['#6fd8d8', '#3796a0'], accent: '#c0f0f0', type: 'ice' },
  { nameRu: 'Сатурн',       nameEn: 'Saturn',      radius: 34,   colors: ['#ecd08a', '#c0964a'], accent: '#f7e7b0', type: 'ringed' },
  { nameRu: 'Юпитер',       nameEn: 'Jupiter',     radius: 37.5, colors: ['#d9a06a', '#a86a3e'], accent: '#f2c9a0', type: 'gas' },
  { nameRu: 'Красный карлик', nameEn: 'Red dwarf', radius: 41,   colors: ['#ff7a4a', '#b03020'], accent: '#ffb07a', type: 'redDwarf' },
  { nameRu: 'Солнце',       nameEn: 'Sun',         radius: 44.5, colors: ['#ffdf66', '#ff8c2e'], accent: '#fff3b0', type: 'star' },
  { nameRu: 'Голубой гигант', nameEn: 'Blue giant', radius: 48,  colors: ['#a0c8ff', '#2e5aa0'], accent: '#d0e8ff', type: 'blueGiant' },
  { nameRu: 'Пульсар',      nameEn: 'Pulsar',      radius: 51.5, colors: ['#b0e8ff', '#3a7aa0'], accent: '#e0f8ff', type: 'neutron' },
  { nameRu: 'Чёрная дыра',  nameEn: 'Black hole',  radius: 55,   colors: ['#2a0a10', '#000000'], accent: '#ff9a5a', type: 'blackhole' },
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
export const SCORE_TABLE = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384, 32768, 65536];
export const BIG_BANG_SCORE = 200000; // слияние двух Чёрных дыр ("Большой взрыв")
export const COMBO_WINDOW = 1.5;      // окно для наращивания комбо, сек

// --- Очередь сброса ------------------------------------------------------
// Веса выпадения планет теперь в src/config/difficulty.js (spawnWeights).

// --- Геймплей ------------------------------------------------------------
export const GAME = {
  dropCooldown: 0.45,          // минимальный интервал между сбросами, сек
  shakeFreeUses: 1,            // бесплатных "встряхиваний" за раунд
  shakePower: 900,             // сила импульса при встряхивании
  removeSmallMaxLevel: 1,      // "убрать мелочь" удаляет уровни <= этого
  interstitialCooldown: 150,   // кулдаун межстраничной рекламы, сек (2.5 мин)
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
  if (newLevel > MAX_LEVEL) return BIG_BANG_SCORE;
  return SCORE_TABLE[newLevel] ?? BIG_BANG_SCORE;
}
