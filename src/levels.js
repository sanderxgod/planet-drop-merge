// levels.js — система локаций/уровней: палитры фонов, пороги очков,
// модификаторы сложности и события.

export const LEVELS = [
  {
    id: 1,
    nameRu: 'Орбита Земли',
    nameEn: 'Earth Orbit',
    threshold: 0,
    gravity: 1.0,
    spawnMax: 4,
    event: null,
    bg: {
      top: '#070a1a',
      bottom: '#0e1c3a',
      nebula: ['#12294f', '#0a1c3a', '#1b3a6e'],
      accent: '#4a90d9',
      stars: '#cfe0ff',
    },
  },
  {
    id: 2,
    nameRu: 'Пояс астероидов',
    nameEn: 'Asteroid Belt',
    threshold: 150,
    gravity: 1.04,
    spawnMax: 4,
    event: 'solarWind',
    bg: {
      top: '#150e24',
      bottom: '#2a1630',
      nebula: ['#3a2058', '#24123a', '#4a2a6e'],
      accent: '#b07ad9',
      stars: '#e8d5ff',
    },
  },
  {
    id: 3,
    nameRu: 'Туманность Ориона',
    nameEn: 'Orion Nebula',
    threshold: 400,
    gravity: 1.08,
    spawnMax: 5,
    event: 'gravityPulse',
    bg: {
      top: '#05121f',
      bottom: '#0c2630',
      nebula: ['#0c3a4a', '#08303c', '#0e5a6e'],
      accent: '#3fd8d8',
      stars: '#c9f6f6',
    },
  },
  {
    id: 4,
    nameRu: 'Горизонт событий',
    nameEn: 'Event Horizon',
    threshold: 900,
    gravity: 1.12,
    spawnMax: 5,
    event: 'meteorShower',
    bg: {
      top: '#120a14',
      bottom: '#2a0f1e',
      nebula: ['#4a1630', '#2e0e22', '#5e1a3a'],
      accent: '#e05a5a',
      stars: '#ffd9c9',
    },
  },
  {
    id: 5,
    nameRu: 'Ядро Сверхновой',
    nameEn: 'Supernova Core',
    threshold: 1600,
    gravity: 1.16,
    spawnMax: 5,
    event: 'gravityPulse',
    bg: {
      top: '#1a0a06',
      bottom: '#3a1208',
      nebula: ['#7a2a10', '#4a1608', '#a83a12'],
      accent: '#ffb03a',
      stars: '#fff0d0',
    },
  },
];

export const EVENT_TYPES = {
  solarWind: 'solarWind',
  gravityPulse: 'gravityPulse',
  meteorShower: 'meteorShower',
};

export function levelIndexForScore(score) {
  let idx = 0;
  for (let i = 0; i < LEVELS.length; i++) {
    if (score >= LEVELS[i].threshold) idx = i;
  }
  return idx;
}

export function levelForScore(score) {
  return LEVELS[levelIndexForScore(score)];
}

// Порог следующего уровня (или null, если это последний).
export function nextThreshold(score) {
  const idx = levelIndexForScore(score);
  if (idx + 1 < LEVELS.length) return LEVELS[idx + 1].threshold;
  return null;
}

export function levelName(level, lang) {
  return lang === 'en' ? level.nameEn : level.nameRu;
}

export function eventName(type, lang) {
  const map = {
    solarWind: { ru: 'Солнечный ветер', en: 'Solar wind' },
    gravityPulse: { ru: 'Гравитационный импульс', en: 'Gravity pulse' },
    meteorShower: { ru: 'Метеоритный поток', en: 'Meteor shower' },
  };
  const e = map[type];
  if (!e) return '';
  return lang === 'en' ? e.en : e.ru;
}

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function lerpColor(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const r = Math.round(ca.r + (cb.r - ca.r) * t);
  const g = Math.round(ca.g + (cb.g - ca.g) * t);
  const bl = Math.round(ca.b + (cb.b - ca.b) * t);
  return 'rgb(' + r + ',' + g + ',' + bl + ')';
}

export default { LEVELS, levelIndexForScore, levelForScore, nextThreshold, levelName, eventName, lerpColor };
