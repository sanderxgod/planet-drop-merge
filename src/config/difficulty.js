// config/difficulty.js — кривая сложности, события, веса сброса, режимы сложности.

export const EVENT_TYPES = {
  solarWind: 'solarWind',
  gravityAnomaly: 'gravityAnomaly',
  meteorTremor: 'meteorTremor',
  fastRhythm: 'fastRhythm',
};

export const EVENT_NAMES = {
  solarWind: { ru: 'Солнечный ветер', en: 'Solar wind' },
  gravityAnomaly: { ru: 'Гравитационная аномалия', en: 'Gravity anomaly' },
  meteorTremor: { ru: 'Метеоритная дрожь', en: 'Meteor tremor' },
  fastRhythm: { ru: 'Ускоренный ритм', en: 'Fast rhythm' },
};

// Кривая сложности, выровнена по индексу с LEVELS (config/levels.js).
export const LEVEL_DIFFICULTY = [
  { gravity: 1.00, restitution: 0.12, spawnMax: 4, event: null,           eventInterval: [22, 30] },
  { gravity: 1.04, restitution: 0.13, spawnMax: 4, event: 'solarWind',     eventInterval: [20, 28] },
  { gravity: 1.08, restitution: 0.13, spawnMax: 5, event: 'solarWind',     eventInterval: [18, 26] },
  { gravity: 1.12, restitution: 0.14, spawnMax: 5, event: 'gravityAnomaly', eventInterval: [16, 24] },
  { gravity: 1.16, restitution: 0.14, spawnMax: 5, event: 'gravityAnomaly', eventInterval: [15, 22] },
  { gravity: 1.20, restitution: 0.15, spawnMax: 5, event: 'meteorTremor',  eventInterval: [14, 20] },
  { gravity: 1.24, restitution: 0.15, spawnMax: 5, event: 'meteorTremor',  eventInterval: [13, 19] },
  { gravity: 1.28, restitution: 0.16, spawnMax: 5, event: 'fastRhythm',    eventInterval: [12, 18] },
  { gravity: 1.32, restitution: 0.16, spawnMax: 6, event: 'fastRhythm',    eventInterval: [10, 16] },
];

// Параметры эффектов событий.
export const EVENT_PARAMS = {
  solarWind: { windX: 90, duration: 5, warn: 2.5 },
  gravityAnomaly: { gravityMult: 1.45, duration: 5, warn: 2.5 },
  meteorTremor: { power: 40, duration: 5, warn: 2.5 },
  fastRhythm: { comboBonus: 2, duration: 7, warn: 2.5 },
};

export const DIFFICULTY_MODES = {
  classic: { id: 'classic', nameRu: 'Классика', nameEn: 'Classic', scoreMult: 1.0, gravityExtra: 0.0, eventAggro: 1.0 },
  hardcore: { id: 'hardcore', nameRu: 'Хардкор', nameEn: 'Hardcore', scoreMult: 1.5, gravityExtra: 0.08, eventAggro: 0.65 },
};

// Линейно убывающие веса: мелкие планеты чаще.
export function spawnWeights(max) {
  const w = [];
  for (let i = 0; i <= max; i++) w.push(max - i + 1);
  return w;
}

export function eventName(type, lang) {
  const e = EVENT_NAMES[type];
  if (!e) return '';
  return lang === 'en' ? e.en : e.ru;
}

export function difficultyFor(idx) {
  return LEVEL_DIFFICULTY[Math.min(Math.max(idx, 0), LEVEL_DIFFICULTY.length - 1)];
}

export default { EVENT_TYPES, EVENT_NAMES, LEVEL_DIFFICULTY, EVENT_PARAMS, DIFFICULTY_MODES, spawnWeights, eventName, difficultyFor };
