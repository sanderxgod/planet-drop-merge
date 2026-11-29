// render.js — отрисовка на Canvas 2D: адаптивный layout, планеты, эффекты, UI.

import { PLANETS, WORLD, COLORS, MAX_LEVEL, radiusOf, clamp, GAME } from './config.js';
import * as particles from './particles.js';
import { t } from './i18n.js';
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
let stars = [];        // фоновая "звёздная пыль" (детерминированная)

const TAU = Math.PI * 2;

// --- Инициализация и ресайз ---------------------------------------------
export function init(canvasEl) {
  canvas = canvasEl;
  ctx = canvas.getContext('2d');
  seedStars();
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

function seedStars() {
  stars = [];
  let s = 987654321;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let i = 0; i < 90; i++) {
    stars.push({ x: rnd(), y: rnd(), r: 0.4 + rnd() * 1.4, ph: rnd() * TAU });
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
  drawBackground();

  // тряска экрана при встряхивании стакана
  let shx = 0, shy = 0;
  if (game.shakeFlash > 0) {
    const k = (game.shakeFlash / 0.4) * 5;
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

function drawBackground() {
  const g = ctx.createLinearGradient(0, 0, 0, cssH);
  g.addColorStop(0, COLORS.bgTop);
  g.addColorStop(1, COLORS.bgBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, cssW, cssH);

  // звёзды
  const tNow = performance.now() / 1000;
  ctx.save();
  for (const st of stars) {
    const tw = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(tNow * 2 + st.ph));
    ctx.globalAlpha = 0.15 + 0.5 * tw;
    ctx.fillStyle = '#cfe0ff';
    ctx.beginPath();
    ctx.arc(st.x * cssW, st.y * cssH, st.r, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

// --- Игровое поле (мировые координаты) -----------------------------------
function drawPlayfield(game) {
  drawGlass();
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

function drawGlass() {
  const halfW = WORLD.width / 2;
  const w = WORLD.wall;
  const x0 = -halfW - w;
  const y0 = -w;
  const gw = WORLD.width + w * 2;
  const gh = WORLD.height + w * 2;

  // внешняя рама
  ctx.fillStyle = 'rgba(40, 55, 110, 0.35)';
  roundRect(x0 - 6, y0 - 6, gw + 12, gh + 12, 16);
  ctx.fill();

  // стекло
  const g = ctx.createLinearGradient(0, y0, 0, y0 + gh);
  g.addColorStop(0, 'rgba(120, 150, 230, 0.10)');
  g.addColorStop(1, 'rgba(90, 120, 210, 0.22)');
  ctx.fillStyle = g;
  roundRect(x0, y0, gw, gh, 12);
  ctx.fill();
  ctx.strokeStyle = COLORS.glassEdge;
  ctx.lineWidth = 2;
  roundRect(x0, y0, gw, gh, 12);
  ctx.stroke();

  // внутренняя граница (дно/стенки)
  ctx.strokeStyle = 'rgba(160, 190, 255, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-halfW, 0, WORLD.width, WORLD.height);
}

function drawLossLine(game) {
  const halfW = WORLD.width / 2;
  const danger = game.world.danger;
  const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 1000 * 10);

  ctx.save();
  ctx.strokeStyle = danger ? COLORS.danger : 'rgba(255, 77, 94, 0.55)';
  ctx.lineWidth = danger ? 3 : 2;
  ctx.setLineDash([8, 6]);
  ctx.globalAlpha = danger ? 0.7 + 0.3 * pulse : 0.7;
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
  const lvl = game.queue[0];
  const r = radiusOf(lvl);
  const x = clamp(game.aimX, -WORLD.width / 2 + r, WORLD.width / 2 - r);
  const y = WORLD.spawnY;

  ctx.save();
  ctx.strokeStyle = COLORS.aim;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.55;
  ctx.setLineDash([5, 8]);
  ctx.beginPath();
  ctx.moveTo(x, y + r + 6);
  ctx.lineTo(x, WORLD.lossLineY + 40);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  drawPlanetBody(x, y, lvl, r, 9999 + lvl);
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

function drawPlanets(game) {
  const time = game.world.time;
  for (const p of game.world.planets) {
    const s = spawnScale(time - p.born);
    drawPlanetBody(p.x, p.y, p.level, p.r * s, p.id);
  }
}

function drawPlanetBody(x, y, level, r, seed = 1) {
  const def = PLANETS[level];
  const c0 = def.colors[0];
  const c1 = def.colors[1];
  const type = def.type;
  const rnd = seededRand(seed * 1000 + level * 7 + 13);

  ctx.save();
  ctx.translate(x, y);

  if (type === 'star') {
    const glow = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 2.5);
    glow.addColorStop(0, 'rgba(255, 220, 120, 0.5)');
    glow.addColorStop(0.5, 'rgba(255, 160, 60, 0.22)');
    glow.addColorStop(1, 'rgba(255, 120, 30, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, r * 2.5, 0, TAU); ctx.fill();
  }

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

  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.08, 0, 0, r);
  g.addColorStop(0, def.accent || c0);
  g.addColorStop(0.45, c0);
  g.addColorStop(1, c1);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();

  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip();
  if (type === 'asteroid' || type === 'moon' || type === 'rocky') drawCraters(r, rnd, type === 'asteroid');
  else if (type === 'atmo') drawSwirls(r, rnd);
  else if (type === 'earth') drawContinents(r, rnd);
  else if (type === 'gas') drawStripes(r, rnd, true);
  else if (type === 'ice') drawStripes(r, rnd, false);
  ctx.restore();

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

  const hl = ctx.createRadialGradient(-r * 0.4, -r * 0.45, 0, -r * 0.4, -r * 0.45, r * 0.55);
  hl.addColorStop(0, 'rgba(255,255,255,0.3)');
  hl.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hl;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();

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
  ctx.fillStyle = COLORS.panel;
  roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelBorder;
  ctx.lineWidth = 1.5;
  roundRect(x, y, w, h, 12);
  ctx.stroke();
}

function button(id, x, y, w, h, label, sub, opts = {}) {
  buttons.push({ id, x, y, w, h });
  const primary = !!opts.primary;
  const dim = !!opts.dim;
  ctx.globalAlpha = dim ? 0.55 : 1;
  ctx.fillStyle = primary ? 'rgba(255, 217, 90, 0.92)' : 'rgba(45, 60, 130, 0.8)';
  roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = primary ? '#fff3c0' : 'rgba(150, 175, 255, 0.5)';
  ctx.lineWidth = 1.5;
  roundRect(x, y, w, h, 10);
  ctx.stroke();
  const fc = primary ? '#2a2408' : '#eef1ff';
  if (sub) {
    text(label, x + w / 2, y + h * 0.34, Math.max(12, Math.round(h * 0.34)), fc, 'center', true);
    text(sub, x + w / 2, y + h * 0.72, Math.max(9, Math.round(h * 0.22)), primary ? '#4a3c10' : COLORS.textDim, 'center');
  } else {
    text(label, x + w / 2, y + h / 2, Math.max(12, Math.round(h * 0.36)), fc, 'center', true);
  }
  ctx.globalAlpha = 1;
}

function drawHUD(game) {
  // кнопка звука (всегда доступна)
  const sb = 40;
  const sx = cssW - sb - 10;
  const sy = isDesktop ? 10 : layout.topBar + 10;
  button('sound', sx, sy, sb, sb, game.soundOn ? '🔊' : '🔇', null);

  if (isDesktop) drawDesktopHUD(game);
  else drawMobileHUD(game);
}

function drawDesktopHUD(game) {
  const sp = layout.sidePanel;
  // левая панель: заголовок + счёт + рекорд
  panel(12, 12, sp - 12, cssH - 24);
  text(t('title'), 12 + (sp - 12) / 2, 42, 21, COLORS.text, 'center', true);
  text(t('tagline'), 12 + (sp - 12) / 2, 66, 12, COLORS.textDim, 'center');

  text(t('score'), 12 + (sp - 12) / 2, 108, 14, COLORS.textDim, 'center');
  text(String(game.score), 12 + (sp - 12) / 2, 146, 40, COLORS.text, 'center', true);
  text(t('best'), 12 + (sp - 12) / 2, 186, 14, COLORS.textDim, 'center');
  text(String(game.best), 12 + (sp - 12) / 2, 214, 24, COLORS.accent, 'center', true);

  // правая панель: следующая планета + цепочка + бонусы
  const px = cssW - sp;
  const pw = sp - 12;
  panel(px, 12, pw, cssH - 24);
  const cx = px + pw / 2;

  text(t('next'), cx, 40, 14, COLORS.textDim, 'center');
  const nxt = game.queue[1] ?? 0;
  drawPlanetBody(cx, 82, nxt, 22, 3000 + nxt);

  text(t('chain'), cx, 132, 14, COLORS.textDim, 'center');
  drawChain(cx, 152, game);

  // бонусные кнопки снизу
  const bw = pw - 36;
  const bx = px + 18;
  const shakeFree = game.freeShakeUsed < GAME.shakeFreeUses;
  button('shake', bx, cssH - 24 - 12 - 44 - 8 - 44, bw, 44,
    t('bonusShake'), shakeFree ? t('free') : t('ad'), { dim: game.phase !== Phase.PLAYING });
  button('removeSmall', bx, cssH - 24 - 12 - 44, bw, 44,
    t('bonusRemoveSmall'), t('ad'), { dim: game.phase !== Phase.PLAYING });
}

function drawChain(cx, topY, game) {
  let y = topY;
  const itemH = 22;
  for (let lvl = 0; lvl <= MAX_LEVEL; lvl++) {
    const reached = lvl <= game.maxLevel;
    const isGoal = lvl === MAX_LEVEL;
    const r = 5 + lvl * 0.8;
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
  // верхняя панель
  panel(8, 8, cssW - 16, tb - 12);
  const cy = 8 + (tb - 12) / 2;
  text(t('score'), 24, cy - 12, 11, COLORS.textDim, 'left');
  text(String(game.score), 24, cy + 8, 24, COLORS.text, 'left', true);
  text(t('best') + ' ' + game.best, cssW - 24, cy - 2, 13, COLORS.accent, 'right', true);
  const nxt = game.queue[1] ?? 0;
  drawPlanetBody(cssW / 2 + 40, cy, nxt, 14, 3000 + nxt);
  text(t('next'), cssW / 2 - 26, cy, 11, COLORS.textDim, 'right');

  // нижняя панель с бонусами
  const by = cssH - bb + 8;
  const bh = bb - 20;
  const gap = 10;
  const bw = (cssW - 16 - 16 - gap) / 2;
  panel(8, by, cssW - 16, bh);
  const shakeFree = game.freeShakeUsed < GAME.shakeFreeUses;
  button('shake', 20, by + (bh - 48) / 2, bw, 48,
    t('bonusShake'), shakeFree ? t('free') : t('ad'), { dim: game.phase !== Phase.PLAYING });
  button('removeSmall', 20 + bw + gap, by + (bh - 48) / 2, bw, 48,
    t('bonusRemoveSmall'), t('ad'), { dim: game.phase !== Phase.PLAYING });
}

// --- Оверлеи -------------------------------------------------------------
function drawUI(game) {
  drawHUD(game);
  if (game.phase === Phase.MENU) drawMenu(game);
  else if (game.phase === Phase.GAME_OVER) drawGameOver(game);
  else if (game.paused) drawPauseOverlay(game);
  drawDanger(game);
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
  if (game.best > 0) text(t('best') + ': ' + game.best, cx, cy + 82, 18, COLORS.accent, 'center', true);
  button('play', cx - 110, cy + 116, 220, 56, t('play'), null, { primary: true });
}

function drawGameOver(game) {
  overlay(0.62);
  const cx = cssW / 2;
  const cy = cssH / 2;
  text(t('gameOver'), cx, cy - 140, 36, COLORS.danger, 'center', true);
  text(t('score'), cx, cy - 100, 14, COLORS.textDim, 'center');
  text(String(game.score), cx, cy - 60, 54, COLORS.text, 'center', true);
  text(t('best') + ': ' + game.best, cx, cy - 16, 20, COLORS.accent, 'center', true);
  if (game.newBest) {
    const p = 0.5 + 0.5 * Math.sin(performance.now() / 1000 * 8);
    ctx.globalAlpha = 0.7 + 0.3 * p;
    text('★ ' + t('newBest'), cx, cy + 14, 18, '#ffdf66', 'center', true);
    ctx.globalAlpha = 1;
  }
  const ready = game.canRestart();
  button('restart', cx - 110, cy + 54, 220, 56, t('restart'), null, { primary: true, dim: !ready });
}

function drawPauseOverlay() {
  overlay(0.6);
  text(t('paused'), cssW / 2, cssH / 2, 42, COLORS.text, 'center', true);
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




