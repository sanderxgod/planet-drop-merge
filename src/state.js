// state.js — машина состояний, очки, комбо, очередь, уровни, события, пауза.

import {
  GAME, MAX_LEVEL, PLANETS, SUPERNOVA_SCORE,
  scoreForNewLevel, COMBO_WINDOW,
} from './config.js';
import { createWorld } from './physics.js';
import * as particles from './particles.js';
import * as audio from './audio.js';
import { t, setLang as setI18nLang } from './i18n.js';
import * as sdk from './sdk.js';
import { LEVELS, levelIndexForScore } from './levels.js';

export const Phase = {
  LOADING: 'loading',
  MENU: 'menu',
  PLAYING: 'playing',
  GAME_OVER: 'gameover',
};

const now = () => performance.now() / 1000;

export function createGame() {
  const game = {
    phase: Phase.LOADING,
    paused: false,
    manualPause: false,
    autoPause: false,
    score: 0,
    best: 0,
    soundOn: true,
    newBest: false,
    lang: 'ru',

    combo: 1,
    lastMergeAt: -1e9,
    maxLevel: 0,

    queue: [0, 0],
    aimX: 0,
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
    eventTimer: 12,
    eventType: null,
    eventTimeLeft: 0,
    eventWarnTimer: 0,

    world: null,
  };

  game.world = createWorld({
    onMerge: (lvl, x, y) => game.onMerge(lvl, x, y),
    onSupernova: (x, y) => game.onSupernova(x, y),
    onGameOver: () => game.endGame(),
  });

  // --- Очередь сброса с учётом пула текущего уровня ----------------------
  game.rollLevel = function () {
    const max = LEVELS[game.levelIdx].spawnMax;
    const weights = [];
    for (let i = 0; i <= max; i++) weights.push(max - i + 1);
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i <= max; i++) {
      r -= weights[i];
      if (r <= 0) return i;
    }
    return 0;
  };

  game.fillQueue = function () {
    game.queue = [game.rollLevel(), game.rollLevel()];
  };

  // --- Уровни ------------------------------------------------------------
  game.applyLevel = function (idx) {
    if (idx <= game.levelIdx || idx >= LEVELS.length) return;
    game.levelFrom = game.levelIdx;
    game.levelIdx = idx;
    game.levelFade = 0;
    game.bannerTimer = 2.6;
    const lvl = LEVELS[idx];
    game.eventType = null;
    game.eventTimeLeft = 0;
    game.eventWarnTimer = 0;
    game.eventTimer = lvl.event
      ? GAME.eventMinInterval + Math.random() * (GAME.eventMaxInterval - GAME.eventMinInterval)
      : GAME.eventMinInterval;
    audio.playFanfare();
  };

  game.checkLevel = function () {
    const idx = levelIndexForScore(game.score);
    if (idx > game.levelIdx) game.applyLevel(idx);
  };

  // --- Очки --------------------------------------------------------------
  game.addScore = function (pts) {
    game.score += pts;
    if (game.score > game.best) {
      game.best = game.score;
      game.newBest = true;
    }
    game.checkLevel();
  };

  game.onMerge = function (newLevel, x, y) {
    const cur = now();
    if (cur - game.lastMergeAt < COMBO_WINDOW) game.combo += 1;
    else game.combo = 1;
    game.lastMergeAt = cur;

    const mult = game.combo;
    const pts = scoreForNewLevel(newLevel) * mult;
    game.addScore(pts);
    game.maxLevel = Math.max(game.maxLevel, newLevel);

    // тряска камеры пропорциональна уровню слившейся планеты
    game.shakeFlash = Math.max(game.shakeFlash, 0.28);
    game.shakeStrength = Math.max(game.shakeStrength, 1 + newLevel * 0.6);

    const color = PLANETS[Math.min(newLevel, MAX_LEVEL)].colors[0];
    particles.burst(x, y, color, 16, 240);
    particles.ring(x, y, '#ffffff', 4, 60, 2.5);
    particles.ring(x, y, color, 6, 90, 2, 0.5);
    audio.playMerge(newLevel);

    const r = PLANETS[Math.min(newLevel, MAX_LEVEL)].radius;
    particles.floatText(x, y - r * 0.6, '+' + pts, '#ffffff', 22);
    if (mult >= 2) {
      particles.floatText(x, y - r * 0.6 - 24, t('combo', { n: mult }), '#ffd95a', 16, -46);
    }
    if (newLevel === MAX_LEVEL) {
      particles.floatText(x, y - r - 30, '☀ ' + t('goal'), '#ffdf66', 26, -40);
    }
  };

  game.onSupernova = function (x, y) {
    const pts = SUPERNOVA_SCORE * Math.max(1, game.combo);
    game.addScore(pts);
    game.shakeFlash = Math.max(game.shakeFlash, 0.5);
    game.shakeStrength = Math.max(game.shakeStrength, 9);
    particles.burst(x, y, '#ffffff', 40, 420);
    particles.burst(x, y, '#ffdf66', 30, 360);
    particles.ring(x, y, '#ffffff', 8, 130, 4, 0.7);
    particles.ring(x, y, '#ffdf66', 2, 90, 3, 0.6);
    particles.floatText(x, y, '+' + pts, '#ffdf66', 30, -50);
    audio.playSupernova();
  };

  // --- Сброс -------------------------------------------------------------
  game.drop = function (worldX) {
    if (game.phase !== Phase.PLAYING || game.paused) return;
    if (game.dropCooldownTimer > 0) return;
    const level = game.queue[0];
    game.world.spawn(level, worldX);
    audio.playDrop();
    game.queue.shift();
    game.queue.push(game.rollLevel());
    game.dropCooldownTimer = GAME.dropCooldown;
  };

  // --- Бонусы ------------------------------------------------------------
  game.applyShake = function () {
    game.world.shake();
    game.shakeFlash = 0.4;
    game.shakeStrength = 6;
    audio.playShake();
  };

  game.shake = async function () {
    if (game.phase !== Phase.PLAYING || game.paused) return;
    if (game.freeShakeUsed < GAME.shakeFreeUses) {
      game.freeShakeUsed += 1;
      game.applyShake();
      return;
    }
    const ok = await sdk.showRewardedVideo();
    if (ok) game.applyShake();
  };

  game.removeSmall = async function () {
    if (game.phase !== Phase.PLAYING || game.paused) return;
    const ok = await sdk.showRewardedVideo();
    if (!ok) return;
    const removed = game.world.removeSmall();
    for (const p of removed) {
      particles.burst(p.x, p.y, '#ffffff', 10, 200);
      particles.ring(p.x, p.y, '#9fb6f0', 4, p.r + 18, 2, 0.4);
    }
    audio.playReward();
  };

  // --- Пауза -------------------------------------------------------------
  game.pause = function () {
    if (game.phase !== Phase.PLAYING) return;
    game.manualPause = true;
    audio.playPause();
  };

  game.resume = function () {
    if (game.manualPause) {
      game.manualPause = false;
      audio.playPause();
    }
  };

  game.togglePause = function () {
    if (game.phase !== Phase.PLAYING) return;
    if (game.paused) game.resume();
    else game.pause();
  };

  game.goToMenu = function () {
    game.manualPause = false;
    game.autoPause = false;
    game.paused = false;
    game.phase = Phase.MENU;
    sdk.gameplayStop();
  };

  // --- Язык --------------------------------------------------------------
  game.setLanguage = function (lang) {
    game.lang = lang;
    setI18nLang(lang);
    sdk.saveData({ best: game.best, sound: game.soundOn, lang });
  };

  // --- Жизненный цикл раунда ---------------------------------------------
  game.startGame = function () {
    game.world.reset();
    particles.clear();
    game.score = 0;
    game.newBest = false;
    game.combo = 1;
    game.lastMergeAt = -1e9;
    game.maxLevel = 0;
    game.aimX = 0;
    game.dropCooldownTimer = 0;
    game.freeShakeUsed = 0;
    game.shakeFlash = 0;
    game.shakeStrength = 0;
    game.levelIdx = 0;
    game.levelFrom = 0;
    game.levelFade = 1;
    game.bannerTimer = 0;
    game.eventTimer = GAME.eventMinInterval;
    game.eventType = null;
    game.eventTimeLeft = 0;
    game.eventWarnTimer = 0;
    game.manualPause = false;
    game.autoPause = false;
    game.paused = false;
    game.fillQueue();
    game.phase = Phase.PLAYING;
    sdk.gameplayStart();
  };

  game.endGame = function () {
    if (game.phase !== Phase.PLAYING) return;
    game.phase = Phase.GAME_OVER;
    game.gameOverAt = now();
    game.manualPause = false;
    sdk.gameplayStop();
    audio.playGameOver();
    sdk.saveData({ best: game.best, sound: game.soundOn, lang: game.lang });
  };

  // Рестарт после проигрыша (с межстраничной рекламой по кулдауну).
  game.restart = async function () {
    const cur = now();
    if (game.phase === Phase.GAME_OVER && cur - game.lastInterstitialAt > GAME.interstitialCooldown) {
      await sdk.showFullscreenAdv();
      game.lastInterstitialAt = now();
    }
    game.startGame();
  };

  game.canRestart = function () {
    return game.phase === Phase.GAME_OVER && now() - game.gameOverAt > 0.5;
  };

  game.toggleSound = function () {
    game.soundOn = !game.soundOn;
    audio.setMuted(!game.soundOn);
    sdk.saveData({ best: game.best, sound: game.soundOn, lang: game.lang });
    return game.soundOn;
  };

  game.setSound = function (on) {
    game.soundOn = !!on;
    audio.setMuted(!game.soundOn);
  };

  // --- Модификаторы и события -------------------------------------------
  game.applyLevelModifiers = function () {
    const lvl = LEVELS[game.levelIdx];
    let g = lvl.gravity;
    if (game.eventType === 'gravityPulse') g *= 1.35;
    game.world.gravityScale = g;
    game.world.windX = game.eventType === 'solarWind' ? 70 : 0;
  };

  game.triggerEvent = function () {
    const lvl = LEVELS[game.levelIdx];
    if (!lvl.event) return;
    game.eventType = lvl.event;
    game.eventTimeLeft = GAME.eventDuration;
    game.eventWarnTimer = GAME.eventWarn;
    audio.playEventWarn();
  };

  game.updateEvents = function (dt) {
    const lvl = LEVELS[game.levelIdx];
    if (!lvl.event) {
      game.eventType = null;
      game.applyLevelModifiers();
      return;
    }
    if (game.eventType) {
      game.eventWarnTimer = Math.max(0, game.eventWarnTimer - dt);
      game.eventTimeLeft -= dt;
      if (game.eventTimeLeft <= 0) {
        game.eventType = null;
        game.eventTimer = GAME.eventMinInterval + Math.random() * (GAME.eventMaxInterval - GAME.eventMinInterval);
      }
    } else {
      game.eventTimer -= dt;
      if (game.eventTimer <= 0) game.triggerEvent();
    }
    game.applyLevelModifiers();
  };

  // --- Обновление кадра --------------------------------------------------
  game.update = function (dt) {
    game.dropCooldownTimer = Math.max(0, game.dropCooldownTimer - dt);
    game.shakeFlash = Math.max(0, game.shakeFlash - dt);
    game.bannerTimer = Math.max(0, game.bannerTimer - dt);
    if (game.levelFade < 1) game.levelFade = Math.min(1, game.levelFade + dt / 1.2);

    const wasPaused = game.paused;
    game.paused = game.manualPause || game.autoPause;
    if (game.phase === Phase.PLAYING && game.paused !== wasPaused) {
      if (game.paused) sdk.gameplayStop();
      else sdk.gameplayStart();
    }

    const running = game.phase === Phase.PLAYING && !game.paused && !game.world.gameOver;
    if (running) {
      game.updateEvents(dt);
      game.world.step(dt);
    }
    if (!game.paused) particles.update(dt);
  };

  return game;
}

export default { Phase, createGame };
