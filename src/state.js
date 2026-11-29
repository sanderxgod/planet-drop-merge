// state.js — машина состояний, очки, комбо, очередь сброса, бонусы, рекорд.

import {
  GAME, MAX_LEVEL, PLANETS, SUPERNOVA_SCORE,
  scoreForNewLevel, COMBO_WINDOW, SPAWN_WEIGHTS,
} from './config.js';
import { createWorld } from './physics.js';
import * as particles from './particles.js';
import * as audio from './audio.js';
import { t } from './i18n.js';
import * as sdk from './sdk.js';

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
    score: 0,
    best: 0,
    soundOn: true,
    newBest: false,

    combo: 1,
    lastMergeAt: -1e9,
    maxLevel: 0,

    queue: [0, 0],       // текущая и следующая планета
    aimX: 0,
    dropCooldownTimer: 0,
    freeShakeUsed: 0,
    lastInterstitialAt: -1e9,
    gameOverAt: 0,
    shakeFlash: 0,       // таймер визуальной "тряски"

    world: null,
  };

  game.world = createWorld({
    onMerge: (lvl, x, y) => game.onMerge(lvl, x, y),
    onSupernova: (x, y) => game.onSupernova(x, y),
    onGameOver: () => game.endGame(),
  });

  // --- Взвешенный случайный уровень 0..4 ---------------------------------
  game.rollLevel = function () {
    const total = SPAWN_WEIGHTS.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < SPAWN_WEIGHTS.length; i++) {
      r -= SPAWN_WEIGHTS[i];
      if (r <= 0) return i;
    }
    return 0;
  };

  game.fillQueue = function () {
    game.queue = [game.rollLevel(), game.rollLevel()];
  };

  // --- Очки --------------------------------------------------------------
  game.addScore = function (pts) {
    game.score += pts;
    if (game.score > game.best) {
      game.best = game.score;
      game.newBest = true;
    }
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

    const color = PLANETS[Math.min(newLevel, MAX_LEVEL)].colors[0];
    particles.burst(x, y, color, 16, 240);
    particles.ring(x, y, '#ffffff', 4, 60, 2.5);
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
    game.fillQueue();
    game.phase = Phase.PLAYING;
    game.paused = false;
    sdk.gameplayStart();
  };

  game.endGame = function () {
    if (game.phase !== Phase.PLAYING) return;
    game.phase = Phase.GAME_OVER;
    game.gameOverAt = now();
    sdk.gameplayStop();
    audio.playGameOver();
    sdk.saveData({ best: game.best, sound: game.soundOn });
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
    sdk.saveData({ best: game.best, sound: game.soundOn });
    return game.soundOn;
  };

  game.setSound = function (on) {
    game.soundOn = !!on;
    audio.setMuted(!game.soundOn);
  };

  // --- Обновление кадра --------------------------------------------------
  game.update = function (dt) {
    game.dropCooldownTimer = Math.max(0, game.dropCooldownTimer - dt);
    game.shakeFlash = Math.max(0, game.shakeFlash - dt);

    const running = game.phase === Phase.PLAYING && !game.paused && !game.world.gameOver;
    if (running) game.world.step(dt);
    if (!game.paused) particles.update(dt);
  };

  return game;
}

export default { Phase, createGame };
