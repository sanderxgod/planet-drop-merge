// render.js — отрисовка на Canvas 2D: адаптивный layout, фон, планеты, эффекты, UI.

import { PLANETS, WORLD, COLORS, MAX_LEVEL, radiusOf, clamp, GAME } from './config.js';
import { LEVELS, levelName, lerpColor, nextThreshold } from './config/levels.js';
import { eventName, DIFFICULTY_MODES } from './config/difficulty.js';
import { FEVER, SPECIAL } from './config/features.js';
import * as particles from './particles.js';
import { t, getLang } from './i18n.js';
import { Phase } from './state.js';

let canvas = null;
let ctx = null;
let dpr = 1;
let cssW = 0;
let cssH = 0;

let view = { scale: 1, ox: 0, oy: 0 };
let layout = null;
let isDesktop = true;
let buttons = [];      // {id,x,y,w,h} в экранных координатах
let stars = [];        // слои звёзд (параллакс)
let nebula = [];       // детерминированные пятна туманности
let pointer = { x: -9999, y: -9999, down: false };
let promo = { on: false, hideGlass: false };

const TAU = Math.PI * 2;

// --- Инициализация и ресайз ---------------------------------------------
export function init(canvasEl) {
  canvas = canvasEl;
  ctx = canvas.getContext('2d');
  seedStars();
  seedNebula();
}

export function resize(width, height) {
  cssW = width;
  cssH = height;
  dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  canvas.width = Math.max(1, Math.round(cssW * dpr));
  canvas.height = Math.max(1, Math.round(cssH * dpr));
  canvas.style.width = cssW + 'px';
  canvas.style.height = cssH + 'px';
  computeLayout();
}

export function setPointer(x, y) { pointer.x = x; pointer.y = y; }
export function setPointerDown(d) { pointer.down = d; }
export function setPromo(p) { promo = p || { on: false }; }

function seedStars() {
  stars = [];
  let s = 987654321;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let i = 0; i < 140; i++) {
    stars.push({
      x: rnd(), y: rnd(),
      r: 0.3 + rnd() * 1.4,
      depth: 0.3 + rnd() * 0.7, // 0.3..1 (ближе = больше)
      ph: rnd() * TAU,
    });
  }
}

function seedNebula() {
  nebula = [];
  let s = 1234567;
  const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  for (let i = 0; i < 4; i++) {
    nebula.push({ x: rnd(), y: rnd(), r: 0.22 + rnd() * 0.35, ph: rnd() * TAU, spd: 0.004 + rnd() * 0.008 });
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
    oy: offsetY - worldTop * scale,
  };
  layout = { availX, availY, availW, availH, sidePanel, topBar, bottomBar };
}

// --- Трансформации -------------------------------------------------------
export function worldToScreen(wx, wy) {
  return { x: view.ox + wx * view.scale, y: view.oy + wy * view.scale };
}

export function screenToWorld(sx, sy) {
  return { x: (sx - view.ox) / view.scale, y: (sy - view.oy) / view.scale };
}

export function hitButton(sx, sy) {
  for (const b of buttons) {
    if (sx >= b.x && sx <= b.x + b.w && sy >= b.y && sy <= b.y + b.h) return b.id;
  }
  return null;
}

// --- Главная отрисовка ---------------------------------------------------
export function render(game) {
  if (!ctx) return;
  buttons = [];

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawBackground(game);

  // промо-режим: только фон + планеты (генерация артов без UI)
  if (promo.on) {
    if (promo.scene) {
      for (const s of promo.scene) drawPlanetBody(s.x, s.y, s.level, s.r, 7000 + s.level);
      return;
    }
    ctx.save();
    ctx.translate(view.ox, view.oy);
    ctx.scale(view.scale, view.scale);
    if (!promo.hideGlass) drawGlass(game);
    drawPlanets(game);
    drawParticles();
    ctx.restore();
    return;
  }

  // тряска камеры (сила зависит от shakeStrength)
  let shx = 0, shy = 0;
  if (game.shakeFlash > 0) {
    const k = game.shakeStrength * Math.min(1, game.shakeFlash / 0.4);
    shx = (Math.random() * 2 - 1) * k;
    shy = (Math.random() * 2 - 1) * k;
  }

  ctx.save();
  ctx.translate(view.ox + shx, view.oy + shy);
  ctx.scale(view.scale, view.scale);
  drawPlayfield(game);
  ctx.restore();

  drawUI(game);
}

// --- Фон -----------------------------------------------------------------
function mixBg(a, b, t) {
  if (t <= 0) return a;
  if (t >= 1) return b;
  return {
    top: lerpColor(a.top, b.top, t),
    bottom: lerpColor(a.bottom, b.bottom, t),
    nebula: a.nebula.map((c, i) => lerpColor(c, (b.nebula[i] || c), t)),
    accent: lerpColor(a.accent, b.accent, t),
    stars: lerpColor(a.stars, b.stars, t),
  };
}

function drawBackground(game) {
  const from = LEVELS[game.levelFrom] || LEVELS[0];
  const to = LEVELS[game.levelIdx] || LEVELS[0];
  const bg = mixBg(from.bg, to.bg, game.levelFade);

  const g = ctx.createLinearGradient(0, 0, 0, cssH);
  g.addColorStop(0, bg.top);
  g.addColorStop(1, bg.bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, cssW, cssH);

  drawNebula(bg);
  drawStars(bg);
  drawComets();
  drawTheme(to.theme, bg.accent);
}

function drawNebula(bg) {
  const tNow = performance.now() / 1000;
  for (let i = 0; i < nebula.length; i++) {
    const n = nebula[i];
    const nx = (n.x + tNow * n.spd * 0.1) % 1;
    const ny = (n.y + Math.sin(tNow * 0.05 + n.ph) * 0.03) % 1;
    const px = ((nx + 1) % 1) * cssW;
    const py = ((ny + 1) % 1) * cssH;
    const pr = n.r * Math.max(cssW, cssH);
    const col = bg.nebula[i % bg.nebula.length];
    const grad = ctx.createRadialGradient(px, py, 0, px, py, pr);
    grad.addColorStop(0, col);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawStars(bg) {
  const tNow = performance.now() / 1000;
  for (const st of stars) {
    // параллакс: дальние звёзды почти не движутся, ближние — быстрее
    const px = (st.x + tNow * 0.006 * st.depth) % 1;
    const py = (st.y + tNow * 0.002 * st.depth) % 1;
    const tw = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(tNow * 2 + st.ph));
    ctx.globalAlpha = (0.12 + 0.55 * tw) * st.depth;
    ctx.fillStyle = bg.stars;
    ctx.beginPath();
    ctx.arc(px * cssW, py * cssH, st.r * st.depth, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawComets() {
  const tNow = performance.now() / 1000;
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const period = 16 + i * 8;
    const speed = 0.05 + i * 0.02;
    const p = (tNow * speed + i * 0.35) % 1;
    const x = -0.25 * cssW + p * 1.5 * cssW;
    const y = (0.12 + i * 0.26) * cssH + Math.sin(p * TAU + i) * 50;
    const len = 70 + i * 40;
    const ang = Math.atan2(0.45, 1);
    const grad = ctx.createLinearGradient(x, y, x - Math.cos(ang) * len, y - Math.sin(ang) * len);
    grad.addColorStop(0, 'rgba(255,255,255,0.55)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - Math.cos(ang) * len, y - Math.sin(ang) * len);
    ctx.stroke();
  }
  ctx.restore();
}

// --- Игровое поле (мировые координаты) -----------------------------------
function drawPlayfield(game) {
  drawGlass(game);
  drawLossLine(game);
  drawAimGuide(game);
  drawPlanets(game);
  drawParticles();
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// --- Стакан (энергобарьер) ----------------------------------------------
function drawGlass(game) {
  const halfW = WORLD.width / 2;
  const w = WORLD.wall;
  const x0 = -halfW - w;
  const y0 = -w;
  const gw = WORLD.width + w * 2;
  const gh = WORLD.height + w * 2;
  const from = LEVELS[game.levelFrom].bg;
  const to = LEVELS[game.levelIdx].bg;
  const accent = lerpColor(from.accent, to.accent, game.levelFade);
  const flash = game.world.wallFlash || 0;

  ctx.save();
  // внешняя неоновая рама (свечение, усиливается при ударе)
  ctx.shadowColor = accent;
  ctx.shadowBlur = 14 + flash * 46;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2 + flash * 2.5;
  roundRect(x0 - 4, y0 - 4, gw + 8, gh + 8, 16);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // стекло
  const g = ctx.createLinearGradient(0, y0, 0, y0 + gh);
  g.addColorStop(0, 'rgba(120, 150, 230, 0.10)');
  g.addColorStop(1, 'rgba(90, 120, 210, 0.20)');
  ctx.fillStyle = g;
  roundRect(x0, y0, gw, gh, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160, 190, 255, 0.45)';
  ctx.lineWidth = 1.5;
  roundRect(x0, y0, gw, gh, 12);
  ctx.stroke();

  // внутренние грани (дно/стенки)
  ctx.strokeStyle = 'rgba(160, 190, 255, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-halfW, 0, WORLD.width, WORLD.height);

  // подсветка дна
  const floor = ctx.createLinearGradient(0, WORLD.height - 44, 0, WORLD.height + w);
  floor.addColorStop(0, 'rgba(160, 190, 255, 0)');
  floor.addColorStop(1, 'rgba(160, 190, 255, 0.28)');
  ctx.fillStyle = floor;
  ctx.fillRect(-halfW, WORLD.height - 44, WORLD.width, 44 + w);

  ctx.restore();
}

// --- Красная линия проигрыша --------------------------------------------
function drawLossLine(game) {
  const halfW = WORLD.width / 2;
  const danger = game.world.danger;
  const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 1000 * 10);

  ctx.save();
  if (danger) {
    const gz = ctx.createLinearGradient(0, 0, 0, WORLD.lossLineY);
    gz.addColorStop(0, 'rgba(255, 77, 94, 0)');
    gz.addColorStop(1, 'rgba(255, 77, 94, ' + (0.12 + 0.1 * pulse) + ')');
    ctx.fillStyle = gz;
    ctx.fillRect(-halfW, 0, WORLD.width, WORLD.lossLineY);
  }
  ctx.strokeStyle = danger ? COLORS.danger : 'rgba(255, 77, 94, 0.55)';
  ctx.lineWidth = danger ? 3 : 2;
  ctx.setLineDash([8, 6]);
  ctx.globalAlpha = danger ? 0.7 + 0.3 * pulse : 0.6;
  ctx.beginPath();
  ctx.moveTo(-halfW, WORLD.lossLineY);
  ctx.lineTo(halfW, WORLD.lossLineY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

// --- Прицел и текущая планета -------------------------------------------
function drawAimGuide(game) {
  if (game.phase !== Phase.PLAYING) return;
  const item = game.queue[0] || { kind: 'planet', level: 0 };
  const isSpecial = item.kind === 'special';
  const r = isSpecial ? (item.special === 'blackhole' ? SPECIAL.blackHoleRadius : 14) : radiusOf(item.level);
  const x = clamp(game.aimSmoothX ?? game.aimX, -WORLD.width / 2 + r, WORLD.width / 2 - r);
  const y = WORLD.spawnY;

  // умная линия: до поверхности первой планеты под прицелом или до дна
  let endY = WORLD.height;
  for (const p of game.world.planets) {
    const dx = p.x - x;
    if (Math.abs(dx) <= p.r && p.y > y) {
      const top = p.y - Math.sqrt(Math.max(0, p.r * p.r - dx * dx));
      if (top < endY) endY = top;
    }
  }
  endY = Math.max(y + r + 4, endY);

  ctx.save();
  const grad = ctx.createLinearGradient(0, y + r, 0, endY);
  grad.addColorStop(0, 'rgba(127, 208, 255, 0.7)');
  grad.addColorStop(1, 'rgba(127, 208, 255, 0.05)');
  ctx.strokeStyle = grad;
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 8]);
  ctx.beginPath();
  ctx.moveTo(x, y + r + 4);
  ctx.lineTo(x, endY);
  ctx.stroke();
  ctx.setLineDash([]);

  // полупрозрачный контур посадки
  ctx.strokeStyle = 'rgba(127, 208, 255, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(x, endY, r, r * 0.35, 0, 0, TAU);
  ctx.stroke();
  ctx.restore();

  if (isSpecial) drawSpecialBody(x, y, item.special, r);
  else drawPlanetBody(x, y, item.level, r, 9999 + item.level);
}

// --- Планеты -------------------------------------------------------------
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
  let s = (seed >>> 0) || 1;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hexToRgba(hex, a) {
  const h = hex.replace('#', '');
  const n = parseInt(h, 16);
  return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
}

function drawPlanets(game) {
  const time = game.world.time;
  for (const p of game.world.planets) {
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
  const rnd = seededRand(seed * 1000 + level * 7 + 13);

  ctx.save();
  ctx.translate(x, y);

  // атмосферное свечение (rim light)
  if (r > 3) {
    const rim = ctx.createRadialGradient(0, 0, r * 0.68, 0, 0, r * 1.35);
    rim.addColorStop(0, 'rgba(0,0,0,0)');
    rim.addColorStop(0.8, 'rgba(0,0,0,0)');
    rim.addColorStop(1, hexToRgba(def.accent, 0.32));
    ctx.fillStyle = rim;
    ctx.beginPath(); ctx.arc(0, 0, r * 1.35, 0, TAU); ctx.fill();
  }

  // свечение звёздных типов
  if (type === 'star') drawStarGlow(r, '255,224,130', '255,160,60', 2.6);
  else if (type === 'redDwarf') drawStarGlow(r, '255,150,90', '200,60,30', 2.0);
  else if (type === 'blueGiant') drawStarGlow(r, '180,210,255', '90,140,255', 2.4);
  else if (type === 'neutron') drawStarGlow(r, '190,235,255', '110,170,220', 2.2);
  else if (type === 'blackhole') drawStarGlow(r, '255,154,90', '160,60,20', 2.8);

  if (type === 'star') drawCorona(r);
  else if (type === 'redDwarf') drawFlare(r);

  // задняя половина кольца Сатурна
  if (type === 'ringed') {
    ctx.save();
    ctx.rotate(-0.32);
    ctx.strokeStyle = 'rgba(240, 220, 150, 0.5)';
    ctx.lineWidth = r * 0.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.72, r * 0.6, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  // тело
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.06, 0, 0, r);
  g.addColorStop(0, def.accent || c0);
  g.addColorStop(0.45, c0);
  g.addColorStop(1, c1);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();

  // чёрная дыра: тёмное ядро
  if (type === 'blackhole') {
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, TAU); ctx.fill();
  }

  // детали (внутри круга), текстуры медленно вращаются
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip();
  ctx.rotate(spin);
  if (type === 'asteroid' || type === 'moon' || type === 'rocky') drawCraters(r, rnd, type === 'asteroid');
  else if (type === 'atmo') drawSwirls(r, rnd);
  else if (type === 'earth') drawContinents(r, rnd);
  else if (type === 'gas') drawStripes(r, rnd, true);
  else if (type === 'ice') drawStripes(r, rnd, false);
  else if (type === 'blueGiant') drawProminences(r, rnd);
  ctx.restore();

  // пульсар: вращающиеся джеты; чёрная дыра: аккреционный диск
  if (type === 'neutron') drawBeams(r);
  if (type === 'blackhole') drawAccretion(r);

  // передняя половина кольца
  if (type === 'ringed') {
    ctx.save();
    ctx.rotate(-0.32);
    ctx.strokeStyle = 'rgba(240, 220, 150, 0.3)';
    ctx.lineWidth = r * 0.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.72, r * 0.6, 0, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  // обводка для читаемости
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.26)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(0, 0, Math.max(1, r - 0.5), 0, TAU); ctx.stroke();

  // блик
  const hl = ctx.createRadialGradient(-r * 0.4, -r * 0.45, 0, -r * 0.4, -r * 0.45, r * 0.55);
  hl.addColorStop(0, 'rgba(255,255,255,0.32)');
  hl.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hl;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();

  ctx.restore();
}

function drawCorona(r) {
  const tNow = performance.now() / 1000;
  const spikes = 12;
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 200, 100, 0.35)';
  ctx.lineWidth = Math.max(1, r * 0.06);
  for (let i = 0; i < spikes; i++) {
    const a = (i / spikes) * TAU + Math.sin(tNow + i) * 0.05;
    const len = r * (1.25 + 0.2 * Math.sin(tNow * 2 + i * 1.3));
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStarGlow(r, c0, c1, mult) {
  const glow = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * mult);
  glow.addColorStop(0, 'rgba(' + c0 + ',0.55)');
  glow.addColorStop(0.5, 'rgba(' + c1 + ',0.22)');
  glow.addColorStop(1, 'rgba(' + c1 + ',0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, r * mult, 0, TAU); ctx.fill();
}

function drawFlare(r) {
  const tNow = performance.now() / 1000;
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 150, 90, 0.5)';
  ctx.lineWidth = Math.max(1, r * 0.05);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + Math.sin(tNow + i) * 0.1;
    const len = r * (1.2 + 0.15 * Math.sin(tNow * 3 + i));
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.restore();
}

function drawProminences(r, rnd) {
  ctx.strokeStyle = 'rgba(210, 235, 255, 0.5)';
  ctx.lineWidth = r * 0.04;
  for (let i = 0; i < 4; i++) {
    const a = rnd() * TAU;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7, r * 0.35, a, a + 1.2);
    ctx.stroke();
  }
}

function drawBeams(r) {
  const tNow = performance.now() / 1000;
  ctx.save();
  ctx.rotate(tNow * 3);
  for (let i = 0; i < 2; i++) {
    const a = i * Math.PI;
    const grad = ctx.createLinearGradient(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, Math.cos(a) * r * 2.2, Math.sin(a) * r * 2.2);
    grad.addColorStop(0, 'rgba(190,235,255,0.8)');
    grad.addColorStop(1, 'rgba(190,235,255,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = r * 0.12;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6);
    ctx.lineTo(Math.cos(a) * r * 2.2, Math.sin(a) * r * 2.2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawAccretion(r) {
  ctx.save();
  ctx.rotate(0.22);
  const g = ctx.createLinearGradient(-r * 1.5, 0, r * 1.5, 0);
  g.addColorStop(0, 'rgba(255,154,90,0.15)');
  g.addColorStop(0.3, 'rgba(255,180,90,0.7)');
  g.addColorStop(0.5, 'rgba(255,220,140,0.9)');
  g.addColorStop(0.7, 'rgba(255,180,90,0.7)');
  g.addColorStop(1, 'rgba(255,154,90,0.15)');
  ctx.strokeStyle = g;
  ctx.lineWidth = r * 0.26;
  ctx.beginPath(); ctx.ellipse(0, 0, r * 1.35, r * 0.4, 0, 0, TAU); ctx.stroke();
  ctx.restore();
}

function drawCraters(r, rnd, rough) {
  const n = rough ? 7 : 4;
  for (let i = 0; i < n; i++) {
    const ang = rnd() * TAU;
    const dist = rnd() * r * 0.7;
    const cr = r * (0.06 + rnd() * 0.13);
    const cx = Math.cos(ang) * dist;
    const cy = Math.sin(ang) * dist;
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath(); ctx.arc(cx, cy, cr, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx, cy, cr, 0, TAU); ctx.stroke();
  }
}

function drawSwirls(r, rnd) {
  ctx.strokeStyle = 'rgba(255, 244, 210, 0.3)';
  ctx.lineWidth = r * 0.09;
  for (let i = 0; i < 3; i++) {
    const rad = r * (0.3 + rnd() * 0.55);
    const a0 = rnd() * TAU;
    ctx.beginPath();
    ctx.arc(0, 0, rad, a0, a0 + 1.6 + rnd() * 1.5);
    ctx.stroke();
  }
}

function drawContinents(r, rnd) {
  ctx.fillStyle = 'rgba(96, 190, 100, 0.65)';
  for (let i = 0; i < 5; i++) {
    const ang = rnd() * TAU;
    const dist = rnd() * r * 0.55;
    const cx = Math.cos(ang) * dist;
    const cy = Math.sin(ang) * dist;
    const br = r * (0.16 + rnd() * 0.16);
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.arc(cx + (rnd() * 2 - 1) * br, cy + (rnd() * 2 - 1) * br, br * (0.6 + rnd() * 0.5), 0, TAU);
      ctx.fill();
    }
  }
}

function drawStripes(r, rnd, spot) {
  const bands = 6;
  for (let i = 0; i < bands; i++) {
    const y = -r + (i + 0.5) * (r * 2 / bands);
    const h = r * 2 / bands * (0.5 + rnd() * 0.4);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.10)';
    ctx.fillRect(-r, y - h / 2, r * 2, h);
  }
  if (spot) {
    const sx = rnd() * r * 0.4;
    const sy = rnd() * r * 0.4 - r * 0.1;
    ctx.fillStyle = 'rgba(200, 70, 40, 0.5)';
    ctx.beginPath(); ctx.ellipse(sx, sy, r * 0.16, r * 0.1, 0, 0, TAU); ctx.fill();
  }
}

// --- Частицы -------------------------------------------------------------
function drawParticles() {
  for (const p of particles.dots) {
    const a = 1 - p.life / p.maxLife;
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size * a, 0, TAU); ctx.fill();
  }
  for (const p of particles.sparks) {
    const a = 1 - p.life / p.maxLife;
    ctx.globalAlpha = a;
    ctx.strokeStyle = p.color;
    ctx.lineWidth = p.width;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
    ctx.stroke();
  }
  for (const p of particles.rings) {
    const tt = p.life / p.maxLife;
    const a = 1 - tt;
    const rr = p.r0 + (p.r1 - p.r0) * tt;
    ctx.globalAlpha = a;
    ctx.strokeStyle = p.color;
    ctx.lineWidth = p.width * a;
    ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, TAU); ctx.stroke();
  }
  for (const p of particles.floaters) {
    const tt = p.life / p.maxLife;
    const a = tt < 0.7 ? 1 : 1 - (tt - 0.7) / 0.3;
    const fs = p.size / view.scale;
    ctx.globalAlpha = a;
    ctx.font = 'bold ' + fs + 'px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3 / view.scale;
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.fillStyle = p.color;
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}

// --- UI ------------------------------------------------------------------
function text(str, x, y, size, color, align = 'center', bold = false) {
  ctx.font = (bold ? 'bold ' : '') + size + 'px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function panel(x, y, w, h) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, 'rgba(24, 32, 72, 0.72)');
  g.addColorStop(1, 'rgba(14, 20, 48, 0.72)');
  ctx.fillStyle = g;
  roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140, 165, 240, 0.3)';
  ctx.lineWidth = 1.2;
  roundRect(x, y, w, h, 12);
  ctx.stroke();
  const hg = ctx.createLinearGradient(x, y, x, y + 20);
  hg.addColorStop(0, 'rgba(255,255,255,0.06)');
  hg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hg;
  roundRect(x + 1, y + 1, w - 2, 18, 10);
  ctx.fill();
}

function button(id, x, y, w, h, label, sub, opts = {}) {
  buttons.push({ id, x, y, w, h });
  const primary = !!opts.primary;
  const dim = !!opts.dim;
  const hover = !dim && pointer.x >= x && pointer.x <= x + w && pointer.y >= y && pointer.y <= y + h;
  const active = hover && pointer.down;

  ctx.save();
  ctx.globalAlpha = dim ? 0.5 : 1;
  const fill = primary
    ? (hover ? 'rgba(255, 225, 120, 0.98)' : 'rgba(255, 217, 90, 0.92)')
    : (hover ? 'rgba(60, 78, 150, 0.9)' : 'rgba(42, 56, 120, 0.82)');
  ctx.fillStyle = fill;
  if (active) roundRect(x + 1, y + 2, w - 2, h - 2, 10);
  else roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = primary ? '#fff3c0' : (hover ? 'rgba(180, 200, 255, 0.7)' : 'rgba(150, 175, 255, 0.45)');
  ctx.lineWidth = hover ? 2 : 1.4;
  if (active) roundRect(x + 1, y + 2, w - 2, h - 2, 10);
  else roundRect(x, y, w, h, 10);
  ctx.stroke();

  const fc = primary ? '#2a2408' : '#eef1ff';
  if (sub) {
    text(label, x + w / 2, y + h * 0.34, Math.max(12, Math.round(h * 0.34)), fc, 'center', true);
    text(sub, x + w / 2, y + h * 0.72, Math.max(9, Math.round(h * 0.22)), primary ? '#4a3c10' : COLORS.textDim, 'center');
  } else {
    text(label, x + w / 2, y + h / 2, Math.max(12, Math.round(h * 0.36)), fc, 'center', true);
  }
  ctx.restore();
}

function drawHUD(game) {
  if (isDesktop) drawDesktopHUD(game);
  else drawMobileHUD(game);
}

// --- Индикатор уровня и прогресс ----------------------------------------
function drawLevelInfo(game, x, y, w) {
  const lvl = LEVELS[game.levelIdx];
  const lang = getLang();
  text(t('levelLabel') + ' ' + lvl.id + ' · ' + levelName(lvl, lang), x + w / 2, y, 13, COLORS.accent, 'center', true);
  const next = nextThreshold(game.score);
  if (next != null) {
    const frac = clamp((game.score - lvl.threshold) / (next - lvl.threshold), 0, 1);
    const by = y + 16;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    roundRect(x, by, w, 8, 4);
    ctx.fill();
    if (frac > 0.01) {
      ctx.fillStyle = COLORS.accent;
      roundRect(x, by, Math.max(6, w * frac), 8, 4);
      ctx.fill();
    }
    text(t('nextLevel') + ' ' + next, x + w / 2, by + 15, 10, COLORS.textDim, 'center');
  }
}

function drawDesktopHUD(game) {
  const sp = layout.sidePanel;
  panel(12, 12, sp - 12, cssH - 24);
  const cx = 12 + (sp - 12) / 2;
  text(t('title'), cx, 40, 20, COLORS.text, 'center', true);
  text(t('tagline'), cx, 62, 11, COLORS.textDim, 'center');

  text(t('score'), cx, 102, 13, COLORS.textDim, 'center');
  text(String(Math.round(game.displayScore)), cx, 136, 38, COLORS.text, 'center', true);
  text(t('best'), cx, 176, 12, COLORS.textDim, 'center');
  text(String(game.getBest()), cx, 200, 22, COLORS.accent, 'center', true);

  drawLevelInfo(game, 22, 234, sp - 34);

  const bw = (sp - 36) / 2;
  const by = cssH - 24 - 12 - 46;
  if (game.phase === Phase.PLAYING) {
    button('pause', 18, by, bw, 46, game.paused ? '▶' : '⏸', t('pause'));
  } else {
    button('pause', 18, by, bw, 46, '⏸', t('pause'), { dim: true });
  }
  button('sound', 18 + bw + 8, by, bw, 46, game.soundOn ? '🔊' : '🔇', t('sound'));

  const px = cssW - sp;
  const pw = sp - 12;
  panel(px, 12, pw, cssH - 24);
  const rcx = px + pw / 2;
  text(t('next'), rcx, 40, 13, COLORS.textDim, 'center');
  const nxt = game.queue[1] || { kind: 'planet', level: 0 };
  if (nxt.kind === 'special') drawSpecialBody(rcx, 82, nxt.special, 22);
  else drawPlanetBody(rcx, 82, nxt.level, 22, 3000 + nxt.level);
  text(t('chain'), rcx, 132, 13, COLORS.textDim, 'center');
  drawChain(rcx, 152, game);

  const bbx = px + 18;
  const bbw = pw - 36;
  const shakeFree = game.freeShakeUsed < GAME.shakeFreeUses;
  button('shake', bbx, cssH - 24 - 12 - 44 - 8 - 44, bbw, 44, t('bonusShake'), shakeFree ? t('free') : t('ad'), { dim: game.phase !== Phase.PLAYING });
  button('removeSmall', bbx, cssH - 24 - 12 - 44, bbw, 44, t('bonusRemoveSmall'), t('ad'), { dim: game.phase !== Phase.PLAYING });
}

function drawChain(cx, topY, game) {
  let y = topY;
  const itemH = 18;
  for (let lvl = 0; lvl <= MAX_LEVEL; lvl++) {
    const reached = lvl <= game.maxLevel;
    const isGoal = lvl === MAX_LEVEL;
    const r = 3.5 + lvl * 0.6;
    ctx.globalAlpha = reached ? 1 : 0.32;
    drawPlanetBody(cx, y + r, lvl, r, 5000 + lvl);
    ctx.globalAlpha = 1;
    if (isGoal && reached) {
      const p = 0.5 + 0.5 * Math.sin(performance.now() / 1000 * 6);
      ctx.strokeStyle = 'rgba(255,223,102,' + (0.4 + 0.5 * p) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, y + r, r + 4, 0, TAU);
      ctx.stroke();
    }
    y += itemH;
  }
}

function drawMobileHUD(game) {
  const tb = layout.topBar;
  const bb = layout.bottomBar;
  panel(8, 8, cssW - 16, tb - 12);
  const cy = 8 + (tb - 12) / 2;
  text(t('score'), 22, cy - 10, 10, COLORS.textDim, 'left');
  text(String(Math.round(game.displayScore)), 22, cy + 9, 22, COLORS.text, 'left', true);
  text(t('best') + ' ' + game.getBest(), cssW - 96, cy, 11, COLORS.accent, 'right', true);
  const nxt = game.queue[1] || { kind: 'planet', level: 0 };
  if (nxt.kind === 'special') drawSpecialBody(cssW / 2 + 20, cy, nxt.special, 13);
  else drawPlanetBody(cssW / 2 + 20, cy, nxt.level, 13, 3000 + nxt.level);

  if (game.phase === Phase.PLAYING) button('pause', cssW - 88, 16, 36, 36, game.paused ? '▶' : '⏸');
  else button('pause', cssW - 88, 16, 36, 36, '⏸', null, { dim: true });
  button('sound', cssW - 46, 16, 36, 36, game.soundOn ? '🔊' : '🔇');

  drawLevelInfo(game, 12, tb + 12, cssW - 24);

  const by = cssH - bb + 8;
  const bh = bb - 20;
  const gap = 10;
  const bw = (cssW - 16 - 16 - gap) / 2;
  panel(8, by, cssW - 16, bh);
  const shakeFree = game.freeShakeUsed < GAME.shakeFreeUses;
  button('shake', 20, by + (bh - 48) / 2, bw, 48, t('bonusShake'), shakeFree ? t('free') : t('ad'), { dim: game.phase !== Phase.PLAYING });
  button('removeSmall', 20 + bw + gap, by + (bh - 48) / 2, bw, 48, t('bonusRemoveSmall'), t('ad'), { dim: game.phase !== Phase.PLAYING });
}

// --- Оверлеи -------------------------------------------------------------
function drawUI(game) {
  drawFeverGlow(game);
  drawHUD(game);
  drawFever(game);
  drawQuests(game);
  if (game.phase === Phase.MENU) drawMenu(game);
  else if (game.phase === Phase.GAME_OVER) drawGameOver(game);
  else if (game.paused) drawPauseOverlay(game);
  drawDanger(game);
  drawLevelBanner(game);
  drawEventIndicator(game);
  drawToasts(game);
}

function overlay(alpha) {
  ctx.fillStyle = 'rgba(5, 8, 22, ' + alpha + ')';
  ctx.fillRect(0, 0, cssW, cssH);
}

function drawMenu(game) {
  overlay(0.55);
  const cx = cssW / 2;
  const cy = cssH / 2;
  drawPlanetBody(cx, cy - 130, MAX_LEVEL, 58, 777);
  text(t('title'), cx, cy + 8, 40, COLORS.text, 'center', true);
  text(t('tagline'), cx, cy + 48, 16, COLORS.textDim, 'center');
  if (game.getBest() > 0) text(t('best') + ': ' + game.getBest(), cx, cy + 82, 18, COLORS.accent, 'center', true);
  button('play', cx - 110, cy + 116, 220, 56, t('play'), null, { primary: true });
  const mode = game.getMode();
  button('mode', cx - 110, cy + 182, 220, 46, t('difficulty') + ': ' + (game.lang === 'en' ? mode.nameEn : mode.nameRu), null);
}

function drawGameOver(game) {
  overlay(0.62);
  const cx = cssW / 2;
  const cy = cssH / 2;
  text(t('gameOver'), cx, cy - 140, 36, COLORS.danger, 'center', true);
  text(t('score'), cx, cy - 100, 14, COLORS.textDim, 'center');
  text(String(Math.round(game.displayScore)), cx, cy - 60, 54, COLORS.text, 'center', true);
  text(t('best') + ': ' + game.getBest(), cx, cy - 16, 20, COLORS.accent, 'center', true);
  if (game.newBest) {
    const p = 0.5 + 0.5 * Math.sin(performance.now() / 1000 * 8);
    ctx.globalAlpha = 0.7 + 0.3 * p;
    text('★ ' + t('newBest'), cx, cy + 14, 18, '#ffdf66', 'center', true);
    ctx.globalAlpha = 1;
  }
  const ready = game.canRestart();
  button('restart', cx - 110, cy + 54, 220, 56, t('restart'), null, { primary: true, dim: !ready });
}

function drawPauseOverlay(game) {
  overlay(0.62);
  const cx = cssW / 2;
  const cy = cssH / 2;
  const w = Math.min(360, cssW - 40);
  const h = Math.min(400, cssH - 60);
  const x = cx - w / 2;
  const y = cy - h / 2;
  panel(x, y, w, h);

  text(t('paused'), cx, y + 44, 30, COLORS.text, 'center', true);

  const lvl = LEVELS[game.levelIdx];
  text(t('score') + ': ' + Math.round(game.displayScore), cx, y + 96, 18, COLORS.text, 'center', true);
  text(t('levelLabel') + ' ' + lvl.id + ' · ' + levelName(lvl, getLang()), cx, y + 124, 14, COLORS.accent, 'center', true);
  text(t('best') + ': ' + game.getBest(), cx, y + 150, 15, COLORS.textDim, 'center', true);

  const bw = w - 48;
  const bx = x + 24;
  button('resume', bx, y + 176, bw, 44, t('resume'), null, { primary: true });
  button('pauseRestart', bx, y + 228, bw, 44, t('restart'));
  button('pauseMenu', bx, y + 280, bw, 44, t('mainMenu'));

  const hw = (bw - 10) / 2;
  button('sound', bx, y + 336, hw, 40, game.soundOn ? '🔊' : '🔇', t('sound'));
  button('pauseLang', bx + hw + 10, y + 336, hw, 40, game.lang === 'ru' ? 'EN' : 'RU', t('language'));
}

function drawDanger(game) {
  if (game.phase !== Phase.PLAYING || !game.world.danger) return;
  const frac = clamp(game.world.lossTimer / WORLD.lossTime, 0, 1);
  const y = isDesktop ? 30 : layout.topBar + 28;
  text('⚠ ' + t('danger'), cssW / 2, y, 20, COLORS.danger, 'center', true);
  const bw = Math.min(240, cssW * 0.5);
  const bx = cssW / 2 - bw / 2;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(bx, y + 18, bw, 8, 4);
  ctx.fill();
  if (frac > 0.01) {
    ctx.fillStyle = COLORS.danger;
    roundRect(bx, y + 18, bw * frac, 8, 4);
    ctx.fill();
  }
}

function drawLevelBanner(game) {
  if (game.bannerTimer <= 0) return;
  const lvl = LEVELS[game.levelIdx];
  const total = 2.6;
  const elapsed = total - game.bannerTimer;
  let alpha = 1;
  if (elapsed < 0.25) alpha = elapsed / 0.25;
  else if (game.bannerTimer < 0.5) alpha = game.bannerTimer / 0.5;
  const cx = cssW / 2;
  const y = cssH / 2 - 80;
  ctx.globalAlpha = Math.max(0, alpha);
  text(t('levelUp', { n: lvl.id }), cx, y, 40, COLORS.accent, 'center', true);
  text(levelName(lvl, getLang()), cx, y + 34, 22, COLORS.text, 'center', true);
  ctx.globalAlpha = 1;
}

function drawEventIndicator(game) {
  if (game.eventWarnTimer > 0 && game.eventType) {
    const name = eventName(game.eventType, getLang());
    drawPill(t('eventIncoming', { name }), COLORS.danger);
  } else if (game.eventType) {
    const name = eventName(game.eventType, getLang());
    drawPill(t('modifier', { name }), COLORS.accent);
  }
}

function drawPill(label, color) {
  const w = Math.min(cssW * 0.6, 320);
  const x = cssW / 2 - w / 2;
  const y = isDesktop ? 8 : layout.topBar + 50;
  ctx.fillStyle = 'rgba(10, 14, 32, 0.72)';
  roundRect(x, y, w, 30, 15);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  roundRect(x, y, w, 30, 15);
  ctx.stroke();
  text(label, cssW / 2, y + 15, 14, color, 'center', true);
}

// --- Тема фона ----------------------------------------------------------
function drawTheme(theme, accent) {
  const tNow = performance.now() / 1000;
  ctx.save();
  if (theme === 'pulsar') {
    const px = cssW * 0.82, py = cssH * 0.2;
    const beam = 0.5 + 0.5 * Math.sin(tNow * 4);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(tNow * 0.8);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 90);
    g.addColorStop(0, 'rgba(224, 106, 255, ' + (0.5 + 0.3 * beam) + ')');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 90, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-70, 0); ctx.lineTo(70, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -70); ctx.lineTo(0, 70); ctx.stroke();
    ctx.restore();
  } else if (theme === 'ring') {
    ctx.translate(cssW * 0.2, cssH * 0.75);
    ctx.rotate(-0.3);
    ctx.strokeStyle = 'rgba(255, 217, 106, 0.3)';
    ctx.lineWidth = 18;
    ctx.beginPath(); ctx.ellipse(0, 0, 260, 90, 0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 217, 106, 0.16)';
    ctx.lineWidth = 30;
    ctx.beginPath(); ctx.ellipse(0, 0, 300, 110, 0, 0, TAU); ctx.stroke();
  } else if (theme === 'binary') {
    const a = 0.5 + 0.5 * Math.sin(tNow);
    ctx.fillStyle = 'rgba(255, 154, 90, ' + (0.5 + 0.2 * a) + ')';
    ctx.beginPath(); ctx.arc(cssW * 0.25, cssH * 0.3, 46, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255, 210, 130, ' + (0.5 + 0.2 * (1 - a)) + ')';
    ctx.beginPath(); ctx.arc(cssW * 0.28, cssH * 0.3, 34, 0, TAU); ctx.fill();
  } else if (theme === 'blackhole') {
    const px = cssW * 0.8, py = cssH * 0.25;
    const g = ctx.createRadialGradient(px, py, 0, px, py, 110);
    g.addColorStop(0, '#000');
    g.addColorStop(0.4, 'rgba(255, 90, 106, 0.35)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(px, py, 110, 0, TAU); ctx.fill();
  } else if (theme === 'quantum') {
    for (let i = 0; i < 18; i++) {
      const px = ((i * 0.37 + tNow * 0.02) % 1) * cssW;
      const py = ((i * 0.61 + tNow * 0.03) % 1) * cssH;
      ctx.fillStyle = 'rgba(74, 255, 208, 0.5)';
      ctx.beginPath(); ctx.arc(px, py, 1.5 + (i % 3), 0, TAU); ctx.fill();
    }
  } else if (theme === 'ice') {
    for (let i = 0; i < 14; i++) {
      const px = ((i * 0.29 + tNow * 0.008) % 1) * cssW;
      const py = ((i * 0.53 + tNow * 0.012) % 1) * cssH;
      ctx.strokeStyle = 'rgba(200, 242, 255, 0.5)';
      ctx.lineWidth = 1;
      const s = 3 + (i % 4);
      ctx.beginPath();
      ctx.moveTo(px, py - s); ctx.lineTo(px, py + s);
      ctx.moveTo(px - s, py); ctx.lineTo(px + s, py);
      ctx.moveTo(px - s * 0.7, py - s * 0.7); ctx.lineTo(px + s * 0.7, py + s * 0.7);
      ctx.moveTo(px + s * 0.7, py - s * 0.7); ctx.lineTo(px - s * 0.7, py + s * 0.7);
      ctx.stroke();
    }
  } else if (theme === 'asteroids') {
    for (let i = 0; i < 12; i++) {
      const px = ((i * 0.43 + tNow * 0.015) % 1) * cssW;
      const py = ((i * 0.71 + tNow * 0.01) % 1) * cssH;
      ctx.fillStyle = 'rgba(176, 122, 217, 0.35)';
      ctx.beginPath(); ctx.arc(px, py, 3 + (i % 5), 0, TAU); ctx.fill();
    }
  } else if (theme === 'void') {
    for (let i = 0; i < 6; i++) {
      const py = ((i * 0.19 + tNow * 0.01) % 1) * cssH;
      const a = 0.08 + 0.05 * Math.sin(tNow + i);
      const g = ctx.createLinearGradient(0, py, cssW, py + 60);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.5, 'rgba(154, 106, 255, ' + a + ')');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, py, cssW, 60);
    }
  } else {
    const g = ctx.createLinearGradient(0, 0, cssW, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.3, 'rgba(74, 144, 217, ' + (0.06 + 0.03 * Math.sin(tNow)) + ')');
    g.addColorStop(0.7, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(74, 144, 217, 0.04)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cssW, 60);
  }
  ctx.restore();
}

// --- Спец-объекты --------------------------------------------------------
function drawSpecialBody(x, y, type, r) {
  const tNow = performance.now() / 1000;
  ctx.save();
  ctx.translate(x, y);
  if (type === 'joker') {
    const tail = ctx.createLinearGradient(0, 0, -r * 3, r * 2);
    tail.addColorStop(0, 'rgba(183, 255, 208, 0.8)');
    tail.addColorStop(1, 'rgba(183, 255, 208, 0)');
    ctx.strokeStyle = tail;
    ctx.lineWidth = r * 0.7;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-r * 3, r * 2);
    ctx.stroke();
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#eafff2');
    g.addColorStop(0.5, '#7fffc0');
    g.addColorStop(1, '#2e9e63');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    const p = 0.5 + 0.5 * Math.sin(tNow * 6);
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.4 + 0.3 * p) + ')';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, r + 2, 0, TAU); ctx.stroke();
  } else if (type === 'blackhole') {
    const glow = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 2.2);
    glow.addColorStop(0, 'rgba(154, 106, 255, 0.5)');
    glow.addColorStop(0.6, 'rgba(90, 40, 160, 0.2)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, r * 2.2, 0, TAU); ctx.fill();
    const disc = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.6);
    disc.addColorStop(0, '#05030a');
    disc.addColorStop(0.55, '#120a22');
    disc.addColorStop(0.75, 'rgba(154, 106, 255, 0.7)');
    disc.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = disc;
    ctx.beginPath(); ctx.arc(0, 0, r * 1.6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.7, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// --- Fever-свечение и шкала ---------------------------------------------
function drawFeverGlow(game) {
  if (!game.feverActive) return;
  const p = 0.5 + 0.5 * Math.sin(performance.now() / 1000 * 10);
  const grad = ctx.createRadialGradient(cssW / 2, cssH / 2, Math.min(cssW, cssH) * 0.3, cssW / 2, cssH / 2, Math.max(cssW, cssH) * 0.7);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(255, 200, 60, ' + (0.10 + 0.06 * p) + ')');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, cssW, cssH);
}

function drawFever(game) {
  if (game.phase !== Phase.PLAYING && game.phase !== Phase.GAME_OVER) return;
  const x = isDesktop ? 22 : 12;
  const y = isDesktop ? 296 : layout.topBar + 46;
  const w = isDesktop ? layout.sidePanel - 34 : cssW - 24;
  const frac = clamp(game.feverMeter / FEVER.meterMax, 0, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(x, y, w, 8, 4);
  ctx.fill();
  if (game.feverActive) {
    const p = 0.5 + 0.5 * Math.sin(performance.now() / 1000 * 8);
    ctx.fillStyle = 'rgba(255, 223, 102, ' + (0.6 + 0.4 * p) + ')';
    roundRect(x, y, Math.max(6, w * clamp(game.feverTimeLeft / FEVER.duration, 0, 1)), 8, 4);
    ctx.fill();
    text(t('fever'), x + w / 2, y - 12, 17, '#ffdf66', 'center', true);
  } else if (frac > 0.01) {
    ctx.fillStyle = 'rgba(255, 223, 102, 0.8)';
    roundRect(x, y, Math.max(6, w * frac), 8, 4);
    ctx.fill();
  }
}

function drawQuests(game) {
  if (game.phase !== Phase.PLAYING || !game.quests.length) return;
  if (isDesktop) {
    const x = 18;
    const w = layout.sidePanel - 24;
    let y = 330;
    text(t('quests'), x + w / 2, y, 12, COLORS.textDim, 'center', true);
    y += 18;
    for (const q of game.quests) {
      const name = game.lang === 'en' ? q.def.en : q.def.ru;
      const col = q.done ? '#7fd17f' : COLORS.text;
      text((q.done ? '✓ ' : '○ ') + name, x + 10, y, 11, col, 'left');
      if (!q.done) text(q.progress + '/' + q.def.target, x + w - 10, y, 11, COLORS.textDim, 'right');
      y += 17;
    }
  } else {
    const done = game.quests.filter((q) => q.done).length;
    text(t('quests') + ': ' + done + '/' + game.quests.length, cssW / 2, layout.topBar + 66, 11, COLORS.textDim, 'center');
  }
}

function drawToasts(game) {
  const y0 = isDesktop ? 44 : layout.topBar + 86;
  let i = 0;
  for (const toast of game.toasts) {
    const a = Math.min(1, toast.time / 0.5);
    ctx.globalAlpha = Math.max(0, a);
    const w = Math.min(cssW * 0.7, 360);
    const x = cssW / 2 - w / 2;
    const y = y0 + i * 34;
    ctx.fillStyle = 'rgba(10, 14, 32, 0.82)';
    roundRect(x, y, w, 28, 14);
    ctx.fill();
    ctx.strokeStyle = toast.color;
    ctx.lineWidth = 1.5;
    roundRect(x, y, w, 28, 14);
    ctx.stroke();
    text(toast.text, cssW / 2, y + 14, 14, toast.color, 'center', true);
    i++;
  }
  ctx.globalAlpha = 1;
}







