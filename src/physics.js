// physics.js — физический движок окружностей с фиксированным шагом,
// итеративным position-based солвером, слиянием планет и линией проигрыша.

import { WORLD, PHYSICS, MAX_LEVEL, radiusOf, clamp, GAME } from './config.js';
import { SPECIAL } from './config/features.js';

const MERGE_EPS = 0.6;      // допуск "касания" для слияния (мировые единицы)
const MAX_CASCADE = 6;      // максимум каскадных слияний за один sub-step
const MAX_VELOCITY = 3200;  // ограничение скорости для стабильности

let nextId = 1;

export function createWorld(handlers = {}) {
  const world = {
    planets: [],
    time: 0,
    lossTimer: 0,
    danger: false,
    gameOver: false,
    gravityScale: 1, // множитель гравитации (уровень/события)
    windX: 0,        // горизонтальная сила "солнечного ветра"
    wallFlash: 0,    // таймер подсветки стакана при ударе о стенку/дно
    restitution: PHYSICS.restitution, // упругость (зависит от уровня/режима)
    tremorPower: 0,  // микровибрация при "метеоритной дрожи"
    handlers, // { onMerge, onSupernova, onJoker, onAbsorb, onGameOver }
  };

  const halfW = WORLD.width / 2;

  function newPlanet(level, x, y) {
    return {
      id: nextId++,
      level,
      r: radiusOf(level),
      x, y,
      vx: 0, vy: 0,
      isMerging: false,
      landed: false,
      born: world.time,
      special: null, // null | 'joker' | 'blackhole'
    };
  }

  // --- Сброс планеты -----------------------------------------------------
  world.spawn = function (level, x) {
    const p = newPlanet(level, clamp(x, -halfW + radiusOf(level), halfW - radiusOf(level)), WORLD.spawnY);
    world.planets.push(p);
    return p;
  };

  // --- Сброс спец-объекта (джокер / чёрная дыра) -------------------------
  world.spawnSpecial = function (type, x) {
    const r = type === 'blackhole' ? SPECIAL.blackHoleRadius : 14;
    const p = {
      id: nextId++,
      level: 0,
      r,
      x: clamp(x, -halfW + r, halfW - r),
      y: WORLD.spawnY,
      vx: 0, vy: 0,
      isMerging: false,
      landed: false,
      born: world.time,
      special: type,
    };
    world.planets.push(p);
    return p;
  };

  // --- Интеграция --------------------------------------------------------
  function integrate(p, h) {
    p.vy += PHYSICS.gravity * world.gravityScale * h;
    p.vx += world.windX * h;
    if (world.tremorPower > 0) p.vx += (Math.random() * 2 - 1) * world.tremorPower * h;
    const d = Math.pow(PHYSICS.velocityDamping, h * 120);
    p.vx *= d;
    p.vy *= d;
    const sp = Math.hypot(p.vx, p.vy);
    if (sp > MAX_VELOCITY) {
      p.vx = (p.vx / sp) * MAX_VELOCITY;
      p.vy = (p.vy / sp) * MAX_VELOCITY;
    }
    p.x += p.vx * h;
    p.y += p.vy * h;
  }

  // --- Столкновение планета-планета (position-based) ---------------------
  function massOf(p) {
    let m = p.r * p.r;
    if (p.special === 'blackhole') m *= 25; // чёрная дыра почти не сдвигается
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
    const ca = (mb / total) * overlap;
    const cb = (ma / total) * overlap;
    a.x -= nx * ca;
    a.y -= ny * ca;
    b.x += nx * cb;
    b.y += ny * cb;

    const rvx = b.vx - a.vx;
    const rvy = b.vy - a.vy;
    const velAlongNormal = rvx * nx + rvy * ny;
    if (velAlongNormal < 0) {
      const e = world.restitution;
      const j = (-(1 + e) * velAlongNormal) / (1 / ma + 1 / mb);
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

  // --- Столкновение со стенками -----------------------------------------
  function collideWalls(p) {
    const topY = WORLD.spawnY - 40;
    if (p.x - p.r < -halfW) {
      p.x = -halfW + p.r;
      if (p.vx < 0) { p.vx = -p.vx * PHYSICS.restitution; if (Math.abs(p.vx) > 120) world.wallFlash = 0.18; }
    } else if (p.x + p.r > halfW) {
      p.x = halfW - p.r;
      if (p.vx > 0) { p.vx = -p.vx * PHYSICS.restitution; if (Math.abs(p.vx) > 120) world.wallFlash = 0.18; }
    }
    if (p.y + p.r > WORLD.height) {
      p.y = WORLD.height - p.r;
      if (p.vy > 0) {
        if (Math.abs(p.vy) > 140) world.wallFlash = Math.min(0.4, 0.12 + Math.abs(p.vy) / 1600);
        p.vy = -p.vy * PHYSICS.restitution;
      }
      p.landed = true;
    }
    if (p.y - p.r < topY) { p.y = topY + p.r; if (p.vy < 0) p.vy = -p.vy * PHYSICS.restitution; }
  }

  // --- Поиск и применение слияний (один проход) --------------------------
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

  // --- Чёрная дыра: притяжение и поглощение мелких планет ----------------
  function blackHoleStep(h) {
    const absorbed = new Set();
    for (const bh of world.planets) {
      if (bh.special !== 'blackhole') continue;
      for (const p of world.planets) {
        if (p === bh || p.special) continue;
        const dx = bh.x - p.x;
        const dy = bh.y - p.y;
        const dist = Math.hypot(dx, dy) || 0.0001;
        if (dist < SPECIAL.blackHolePull) {
          const pull = 700 * (1 - dist / SPECIAL.blackHolePull) * h;
          p.vx += (dx / dist) * pull;
          p.vy += (dy / dist) * pull;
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

  // --- Джокер: апгрейдит любую планету на уровень ------------------------
  function specialSweep() {
    for (let i = world.planets.length - 1; i >= 0; i--) {
      const j = world.planets[i];
      if (j.special !== 'joker') continue;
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

  // --- Один шаг физики ---------------------------------------------------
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

  world.step = function (dt) {
    dt = Math.min(dt, PHYSICS.maxDt);
    const steps = Math.max(1, Math.round(dt / PHYSICS.fixedDt));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) substep(h);
    world.time += dt;
    world.wallFlash = Math.max(0, world.wallFlash - dt);
    // время жизни чёрной дыры
    for (let i = world.planets.length - 1; i >= 0; i--) {
      const p = world.planets[i];
      if (p.special === 'blackhole' && world.time - p.born > SPECIAL.blackHoleLife) {
        world.planets.splice(i, 1);
      }
    }
    world.updateLoss(dt);
  };

  // --- Линия проигрыша ---------------------------------------------------
  world.updateLoss = function (dt) {
    let above = false;
    for (const p of world.planets) {
      if (p.landed && p.y < WORLD.lossLineY) { above = true; break; }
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

  // --- Бонус: встряхнуть стакан ------------------------------------------
  world.shake = function () {
    for (const p of world.planets) {
      p.vx += (Math.random() * 2 - 1) * GAME.shakePower;
      p.vy += (Math.random() * -1.1 - 0.1) * GAME.shakePower;
      p.landed = true;
    }
    return world.planets.length;
  };

  // --- Бонус: убрать мелочь ----------------------------------------------
  world.removeSmall = function () {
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

  world.reset = function () {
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

export default { createWorld };
