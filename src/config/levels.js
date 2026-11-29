// config/levels.js — линейка уровней: имя, порог очков, тема фона и палитра.
// (проект zero-build на JS, поэтому .js; темы отрисовываются в render.js)

export const LEVELS = [
  {
    id: 1, nameRu: 'Орбита Земли', nameEn: 'Earth Orbit', threshold: 0, theme: 'earth',
    bg: { top: '#070a1a', bottom: '#0e1c3a', nebula: ['#12294f', '#0a1c3a', '#1b3a6e'], accent: '#4a90d9', stars: '#cfe0ff' },
  },
  {
    id: 2, nameRu: 'Пояс астероидов', nameEn: 'Asteroid Belt', threshold: 150, theme: 'asteroids',
    bg: { top: '#150e24', bottom: '#2a1630', nebula: ['#3a2058', '#24123a', '#4a2a6e'], accent: '#b07ad9', stars: '#e8d5ff' },
  },
  {
    id: 3, nameRu: 'Ледяная туманность', nameEn: 'Icy Nebula', threshold: 350, theme: 'ice',
    bg: { top: '#04121e', bottom: '#0a2436', nebula: ['#0c3a56', '#082a44', '#146a86'], accent: '#5fd8ff', stars: '#c8f2ff' },
  },
  {
    id: 4, nameRu: 'Пульсар', nameEn: 'Pulsar', threshold: 600, theme: 'pulsar',
    bg: { top: '#0e0818', bottom: '#241040', nebula: ['#3a1450', '#260e38', '#5a1a78'], accent: '#e06aff', stars: '#f0d0ff' },
  },
  {
    id: 5, nameRu: 'Кольцо Сатурна', nameEn: 'Rings of Saturn', threshold: 900, theme: 'ring',
    bg: { top: '#100c06', bottom: '#241a08', nebula: ['#3a2a10', '#241c08', '#5a4216'], accent: '#ffd96a', stars: '#ffe9b8' },
  },
  {
    id: 6, nameRu: 'Двойная звезда', nameEn: 'Binary Star', threshold: 1250, theme: 'binary',
    bg: { top: '#160804', bottom: '#301208', nebula: ['#5a1a0a', '#3a1008', '#8a2a10'], accent: '#ff9a5a', stars: '#ffd9c0' },
  },
  {
    id: 7, nameRu: 'Горизонт событий', nameEn: 'Event Horizon', threshold: 1650, theme: 'blackhole',
    bg: { top: '#0a0204', bottom: '#1a060c', nebula: ['#3a0a16', '#260610', '#5a1020'], accent: '#ff5a6a', stars: '#ffc0c8' },
  },
  {
    id: 8, nameRu: 'Край Вселенной', nameEn: 'Edge of Universe', threshold: 2100, theme: 'void',
    bg: { top: '#060410', bottom: '#120a28', nebula: ['#241040', '#160828', '#3a1860'], accent: '#9a6aff', stars: '#d0c0ff' },
  },
  {
    id: 9, nameRu: 'Квантовое ядро', nameEn: 'Quantum Core', threshold: 2600, theme: 'quantum',
    bg: { top: '#001210', bottom: '#042a28', nebula: ['#083a3a', '#062a2a', '#126a5a'], accent: '#4affd0', stars: '#c0fff0' },
  },
];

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

export function nextThreshold(score) {
  const idx = levelIndexForScore(score);
  if (idx + 1 < LEVELS.length) return LEVELS[idx + 1].threshold;
  return null;
}

export function levelName(level, lang) {
  return lang === 'en' ? level.nameEn : level.nameRu;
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

export default { LEVELS, levelIndexForScore, levelForScore, nextThreshold, levelName, lerpColor };
