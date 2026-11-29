// state.js — машина состояний, очки, комбо, очередь, уровни, события, фичи, пауза.

import {
  GAME, MAX_LEVEL, PLANETS, BIG_BANG_SCORE,
  scoreForNewLevel, COMBO_WINDOW,
} from './config.js';
import { LEVELS, levelIndexForScore } from './config/levels.js';
import { DIFFICULTY_MODES, difficultyFor, spawnWeights, EVENT_PARAMS } from './config/difficulty.js';
import { FEVER, SPECIAL, QUESTS, QUEST_COUNT, QUEST_REWARD_FREE_SHAKES } from './config/features.js';
import { createWorld } from './physics.js';
import * as particles from './particles.js';
import * as audio from './audio.js';
import { t, setLang as setI18nLang } from './i18n.js';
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
    manualPause: false,
    autoPause: false,
    score: 0,
    displayScore: 0,
    best: 0,
    bestHardcore: 0,
    soundOn: true,
    newBest: false,
    lang: 'ru',
    modeId: 'classic',

    combo: 1,
    maxCombo: 1,
    lastMergeAt: -1e9,
    maxLevel: 0,

    queue: [],           // [{kind:'planet',level} | {kind:'special',special}]
    aimX: 0,
    aimSmoothX: 0,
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
    eventTimer: 14,
    eventType: null,
    eventTimeLeft: 0,
    eventWarnTimer: 0,

    feverMeter: 0,
    feverActive: false,
    feverTimeLeft: 0,

    quests: [],
    toasts: [],

    world: null,
  };

  game.world = createWorld({
    onMerge: (lvl, x, y) => game.onMerge(lvl, x, y),
    onSupernova: (x, y) => game.onSupernova(x, y),
    onJoker: (lvl, x, y) => game.onJoker(lvl, x, y),
    onAbsorb: (x, y, lvl) => game.onAbsorb(x, y, lvl),
    onGameOver: () => game.endGame(),
  });

  // --- Режим сложности --------------------------------------------------
  game.getMode = function () { return DIFFICULTY_MODES[game.modeId] || DIFFICULTY_MODES.classic; };
  game.toggleMode = function () {
    game.modeId = game.modeId === 'classic' ? 'hardcore' : 'classic';
    sdk.saveData({ best: game.best, bestHardcore: game.bestHardcore, sound: game.soundOn, lang: game.lang, mode: game.modeId });
    return game.modeId;
  };
  game.getBest = function () { return game.modeId === 'hardcore' ? game.bestHardcore : game.best; };

  // --- Очередь ----------------------------------------------------------
  game.rollPlanetLevel = function () {
    const max = difficultyFor(game.levelIdx).spawnMax;
    const weights = spawnWeights(max);
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i <= max; i++) {
      r -= weights[i];
      if (r <= 0) return i;
    }
    return 0;
  };

  game.rollQueueItem = function () {
    const r = Math.random();
    if (r < SPECIAL.jokerChance) return { kind: 'special', special: 'joker' };
    if (r < SPECIAL.jokerChance + SPECIAL.blackHoleChance) return { kind: 'special', special: 'blackhole' };
    return { kind: 'planet', level: game.rollPlanetLevel() };
  };

  game.fillQueue = function () {
    game.queue = [game.rollQueueItem(), game.rollQueueItem()];
  };

  // --- Уровни ------------------------------------------------------------
  game.applyLevel = function (idx) {
    if (idx <= game.levelIdx || idx >= LEVELS.length) return;
    game.levelFrom = game.levelIdx;
    game.levelIdx = idx;
    game.levelFade = 0;
    game.bannerTimer = 2.6;
    const d = difficultyFor(idx);
    game.eventType = null;
    game.eventTimeLeft = 0;
    game.eventWarnTimer = 0;
    game.eventTimer = d.event
      ? d.eventInterval[0] + Math.random() * (d.eventInterval[1] - d.eventInterval[0])
      : 12;
    game.applyLevelModifiers();
    audio.playFanfare();
  };

  game.checkLevel = function () {
    const idx = levelIndexForScore(game.score);
    if (idx > game.levelIdx) game.applyLevel(idx);
  };

  // --- Очки --------------------------------------------------------------
  game.scoreMult = function () {
    let m = game.getMode().scoreMult;
    if (game.feverActive) m *= FEVER.scoreMult;
    return m;
  };

  game.addScore = function (pts) {
    game.score += Math.round(pts);
    if (game.score > game.getBest()) {
      if (game.modeId === 'hardcore') game.bestHardcore = game.score;
      else game.best = game.score;
      game.newBest = true;
    }
    game.checkLevel();
  };

  // --- Fever -------------------------------------------------------------
  game.activateFever = function () {
    if (game.feverActive) return;
    game.feverActive = true;
    game.feverTimeLeft = FEVER.duration;
    game.feverMeter = FEVER.meterMax;
    audio.playFever();
    game.addToast(t('fever'), '#ffdf66');
  };

  game.updateFever = function (dt) {
    if (game.feverActive) {
      game.feverTimeLeft -= dt;
      if (game.feverTimeLeft <= 0) {
        game.feverActive = false;
        game.feverMeter = 0;
      }
    } else {
      game.feverMeter = Math.max(0, game.feverMeter - FEVER.decayPerSec * dt);
    }
  };

  // --- Тосты и задания ---------------------------------------------------
  game.addToast = function (text, color = '#eef1ff') {
    game.toasts.push({ text, color, time: 3.0 });
  };

  game.updateToasts = function (dt) {
    for (let i = game.toasts.length - 1; i >= 0; i--) {
      game.toasts[i].time -= dt;
      if (game.toasts[i].time <= 0) game.toasts.splice(i, 1);
    }
  };

  game.pickQuests = function () {
    const pool = [...QUESTS];
    const picked = [];
    for (let i = 0; i < QUEST_COUNT && pool.length; i++) {
      const idx = Math.floor(Math.random() * pool.length);
      const def = pool.splice(idx, 1)[0];
      picked.push({ def, progress: 0, done: false });
    }
    game.quests = picked;
  };

  game.questProgress = function (q) {
    switch (q.def.metric) {
      case 'combo': return game.maxCombo;
      case 'level': return game.levelIdx + 1;
      case 'planet': return game.maxLevel;
      case 'score': return game.score;
      default: return 0;
    }
  };

  game.checkQuests = function () {
    for (const q of game.quests) {
      if (q.done) continue;
      q.progress = game.questProgress(q);
      if (q.progress >= q.def.target) {
        q.done = true;
        game.freeShakeUsed = Math.max(0, game.freeShakeUsed - QUEST_REWARD_FREE_SHAKES);
        audio.playQuest();
        const name = game.lang === 'en' ? q.def.en : q.def.ru;
        game.addToast('★ ' + t('questDone') + ' ' + name + ' — ' + t('reward'), '#7fd17f');
      }
    }
  };

  // --- Слияния -----------------------------------------------------------
  game.onMerge = function (newLevel, x, y) {
    const cur = now();
    if (cur - game.lastMergeAt < COMBO_WINDOW) game.combo += 1;
    else game.combo = 1;
    game.lastMergeAt = cur;
    game.maxCombo = Math.max(game.maxCombo, game.combo);

    const fastRhythmBonus = game.eventType === 'fastRhythm' ? EVENT_PARAMS.fastRhythm.comboBonus : 0;
    const mult = game.combo + fastRhythmBonus;
    const pts = scoreForNewLevel(newLevel) * mult * game.scoreMult();
    game.addScore(pts);
    const prevMax = game.maxLevel;
    game.maxLevel = Math.max(game.maxLevel, newLevel);
    if (newLevel >= 11 && newLevel > prevMax) {
      const nm = game.lang === 'en' ? PLANETS[newLevel].nameEn : PLANETS[newLevel].nameRu;
      game.addToast('★ ' + t('newPlanet') + ': ' + nm, '#7fd17f');
      audio.playQuest();
    }

    game.shakeFlash = Math.max(game.shakeFlash, 0.28);
    game.shakeStrength = Math.max(game.shakeStrength, 1 + newLevel * 0.6);

    game.feverMeter = Math.min(FEVER.meterMax, game.feverMeter + FEVER.gainPerMerge + (game.combo >= FEVER.triggerCombo ? FEVER.gainPerMerge : 0));
    if (game.feverMeter >= FEVER.meterMax) game.activateFever();

    const color = PLANETS[Math.min(newLevel, MAX_LEVEL)].colors[0];
    particles.burst(x, y, color, 16, 240);
    particles.ring(x, y, '#ffffff', 4, 60, 2.5);
    particles.ring(x, y, color, 6, 90, 2, 0.5);
    audio.playMerge(newLevel, game.combo);

    const r = PLANETS[Math.min(newLevel, MAX_LEVEL)].radius;
    particles.floatText(x, y - r * 0.6, '+' + Math.round(pts), '#ffffff', 22);
    if (mult >= 2) {
      particles.floatText(x, y - r * 0.6 - 24, t('combo', { n: mult }), '#ffd95a', 16, -46);
    }
    if (newLevel === MAX_LEVEL) {
      particles.floatText(x, y - r - 30, '☀ ' + t('goal'), '#ffdf66', 26, -40);
    }
  };

  game.onSupernova = function (x, y) {
    const pts = BIG_BANG_SCORE * Math.max(1, game.combo) * game.scoreMult();
    game.addScore(pts);
    game.shakeFlash = Math.max(game.shakeFlash, 0.7);
    game.shakeStrength = Math.max(game.shakeStrength, 14);
    particles.burst(x, y, '#ffffff', 60, 600);
    particles.burst(x, y, '#ffdf66', 40, 480);
    particles.burst(x, y, '#ff9a5a', 30, 400);
    particles.ring(x, y, '#ffffff', 10, 210, 6, 1.0);
    particles.ring(x, y, '#ffdf66', 4, 140, 4, 0.9);
    particles.floatText(x, y, '💥 BIG BANG!', '#ffdf66', 34, -50);
    particles.floatText(x, y - 28, '+' + Math.round(pts), '#ffffff', 26, -40);
    audio.playSupernova();
  };

  game.onJoker = function (newLevel, x, y) {
    game.addScore(scoreForNewLevel(Math.max(0, newLevel - 1)) * game.scoreMult());
    const prevMaxJ = game.maxLevel;
    game.maxLevel = Math.max(game.maxLevel, newLevel);
    if (newLevel >= 11 && newLevel > prevMaxJ) {
      const nm = game.lang === 'en' ? PLANETS[newLevel].nameEn : PLANETS[newLevel].nameRu;
      game.addToast('★ ' + t('newPlanet') + ': ' + nm, '#7fd17f');
      audio.playQuest();
    }
    particles.burst(x, y, '#b7ffd0', 20, 260);
    particles.ring(x, y, '#b7ffd0', 4, 80, 2.5, 0.5);
    particles.floatText(x, y - 30, t('joker') + '!', '#b7ffd0', 20, -46);
    audio.playJoker();
  };

  game.onAbsorb = function (x, y, level) {
    game.addScore(SPECIAL.blackHoleScore);
    particles.burst(x, y, '#9a6aff', 8, 180);
    audio.playAbsorb();
  };

  // --- Сброс -------------------------------------------------------------
  game.drop = function (worldX) {
    if (game.phase !== Phase.PLAYING || game.paused) return;
    if (game.dropCooldownTimer > 0) return;
    const item = game.queue[0];
    if (item.kind === 'special') game.world.spawnSpecial(item.special, worldX);
    else game.world.spawn(item.level, worldX);
    audio.playDrop();
    game.queue.shift();
    game.queue.push(game.rollQueueItem());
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
    sdk.saveData({ best: game.best, bestHardcore: game.bestHardcore, sound: game.soundOn, lang, mode: game.modeId });
  };

  // --- Жизненный цикл раунда ---------------------------------------------
  game.startGame = function () {
    game.world.reset();
    particles.clear();
    game.score = 0;
    game.displayScore = 0;
    game.newBest = false;
    game.combo = 1;
    game.maxCombo = 1;
    game.lastMergeAt = -1e9;
    game.maxLevel = 0;
    game.aimX = 0;
    game.aimSmoothX = 0;
    game.dropCooldownTimer = 0;
    game.freeShakeUsed = 0;
    game.shakeFlash = 0;
    game.shakeStrength = 0;
    game.levelIdx = 0;
    game.levelFrom = 0;
    game.levelFade = 1;
    game.bannerTimer = 0;
    game.eventTimer = 14;
    game.eventType = null;
    game.eventTimeLeft = 0;
    game.eventWarnTimer = 0;
    game.feverMeter = 0;
    game.feverActive = false;
    game.feverTimeLeft = 0;
    game.toasts.length = 0;
    game.manualPause = false;
    game.autoPause = false;
    game.paused = false;
    game.pickQuests();
    game.fillQueue();
    game.applyLevelModifiers();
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
    sdk.saveData({ best: game.best, bestHardcore: game.bestHardcore, sound: game.soundOn, lang: game.lang, mode: game.modeId });
  };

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

  game.applyMute = function () {
    audio.setMuted(!game.soundOn || game.paused);
  };

  game.toggleSound = function () {
    game.soundOn = !game.soundOn;
    game.applyMute();
    sdk.saveData({ best: game.best, bestHardcore: game.bestHardcore, sound: game.soundOn, lang: game.lang, mode: game.modeId });
    return game.soundOn;
  };

  game.setSound = function (on) {
    game.soundOn = !!on;
    game.applyMute();
  };

  // --- Модификаторы и события -------------------------------------------
  game.applyLevelModifiers = function () {
    const d = difficultyFor(game.levelIdx);
    const mode = game.getMode();
    let g = d.gravity * (1 + mode.gravityExtra);
    if (game.eventType === 'gravityAnomaly') g *= EVENT_PARAMS.gravityAnomaly.gravityMult;
    game.world.gravityScale = g;
    game.world.restitution = d.restitution;
    game.world.windX = game.eventType === 'solarWind' ? EVENT_PARAMS.solarWind.windX : 0;
    game.world.tremorPower = game.eventType === 'meteorTremor' ? EVENT_PARAMS.meteorTremor.power : 0;
  };

  game.triggerEvent = function () {
    const d = difficultyFor(game.levelIdx);
    if (!d.event) return;
    game.eventType = d.event;
    game.eventTimeLeft = EVENT_PARAMS[d.event].duration;
    game.eventWarnTimer = EVENT_PARAMS[d.event].warn;
    audio.playEventWarn();
  };

  game.updateEvents = function (dt) {
    const d = difficultyFor(game.levelIdx);
    const aggro = game.getMode().eventAggro;
    if (!d.event) {
      game.eventType = null;
      game.applyLevelModifiers();
      return;
    }
    if (game.eventType) {
      game.eventWarnTimer = Math.max(0, game.eventWarnTimer - dt);
      game.eventTimeLeft -= dt;
      if (game.eventTimeLeft <= 0) {
        game.eventType = null;
        game.eventTimer = (d.eventInterval[0] + Math.random() * (d.eventInterval[1] - d.eventInterval[0])) * aggro;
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
    game.displayScore += (game.score - game.displayScore) * Math.min(1, dt * 12);
    game.aimSmoothX += (game.aimX - game.aimSmoothX) * Math.min(1, dt * 16);
    if (game.levelFade < 1) game.levelFade = Math.min(1, game.levelFade + dt / 1.2);

    const wasPaused = game.paused;
    game.paused = game.manualPause || game.autoPause;
    if (game.paused !== wasPaused) {
      if (game.phase === Phase.PLAYING) {
        if (game.paused) sdk.gameplayStop();
        else sdk.gameplayStart();
      }
      game.applyMute();
    }

    const running = game.phase === Phase.PLAYING && !game.paused && !game.world.gameOver;
    if (running) {
      game.updateEvents(dt);
      game.updateFever(dt);
      game.checkQuests();
      game.world.step(dt);
    }
    if (!game.paused) particles.update(dt);
    game.updateToasts(dt);
  };

  return game;
}

export default { Phase, createGame };
