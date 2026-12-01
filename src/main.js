// main.js — точка входа: инициализация SDK, канваса, ввода, игровой цикл.

import * as render from './render.js';
import * as input from './input.js';
import { createGame, Phase } from './state.js';
import * as sdk from './sdk.js';
import * as audio from './audio.js';
import { setLang, getLang } from './i18n.js';

const canvas = document.getElementById('game');

render.init(canvas);
const game = createGame();

function onResize() {
  render.resize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', onResize);
onResize();

// --- Обработка ввода -----------------------------------------------------
function handleTap(sx, sy) {
  audio.unlock();
  const btn = render.hitButton(sx, sy);
  if (btn) {
    handleButton(btn);
    return;
  }
  if (game.phase === Phase.MENU) {
    game.startGame();
  } else if (game.phase === Phase.GAME_OVER) {
    if (game.canRestart()) game.restart();
  } else if (game.phase === Phase.PLAYING && !game.paused) {
    const w = render.screenToWorld(sx, sy);
    game.aimX = w.x;
    game.drop(w.x);
  }
}

async function handleButton(id) {
  switch (id) {
    case 'play':
      game.startGame();
      break;
    case 'restart':
      if (game.canRestart()) await game.restart();
      break;
    case 'shake':
      audio.unlock();
      game.shake();
      break;
    case 'removeSmall':
      audio.unlock();
      game.removeSmall();
      break;
    case 'sound':
      audio.unlock();
      game.toggleSound();
      audio.playClick();
      break;
    case 'pause':
      game.togglePause();
      break;
    case 'resume':
      game.resume();
      break;
    case 'pauseRestart':
      audio.playClick();
      game.startGame();
      break;
    case 'pauseMenu':
      audio.playClick();
      game.goToMenu();
      break;
    case 'pauseLang':
      game.setLanguage(game.lang === 'ru' ? 'en' : 'ru');
      break;
    case 'mode':
      audio.unlock();
      game.toggleMode();
      audio.playClick();
      break;
    default:
      break;
  }
}

input.attachInput(canvas, {
  pointerDown() {
    audio.unlock();
    render.setPointerDown(true);
  },
  aim(sx, sy) {
    render.setPointer(sx, sy);
    const w = render.screenToWorld(sx, sy);
    game.aimX = w.x;
  },
  drop(sx, sy) {
    render.setPointerDown(false);
    handleTap(sx, sy);
  },
});

// --- Клавиатура: Esc / P — пауза ----------------------------------------
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' || e.key === 'P' || e.key === 'p' || e.key === 'з' || e.key === 'З') {
    e.preventDefault();
    game.togglePause();
  }
});

// --- Пауза / резюме (авто) ----------------------------------------------
sdk.onPause(() => { game.autoPause = true; });
sdk.onResume(() => { game.autoPause = false; });

// --- Игровой цикл --------------------------------------------------------
let lastTime = performance.now();
function loop(nowMs) {
  requestAnimationFrame(loop);
  const dt = Math.min((nowMs - lastTime) / 1000, 0.05);
  lastTime = nowMs;
  game.update(dt);
  render.render(game);
}
requestAnimationFrame(loop);

// --- Загрузка ------------------------------------------------------------
async function boot() {
  await sdk.initSDK();
  setLang(sdk.detectLang());
  game.environment = sdk.getEnvironment();

  const data = await sdk.loadData();
  if (data.lang) setLang(data.lang);
  game.lang = getLang();
  game.best = Number(data.best) || 0;
  game.bestHardcore = Number(data.bestHardcore) || 0;
  if (data.mode) game.modeId = data.mode;
  game.setSound(data.sound !== false);

  game.phase = Phase.MENU;
  sdk.loadingReady();

  const loading = document.getElementById('loading');
  if (loading) loading.classList.add('hidden');
}

boot();

// Dev-хук для E2E-тестов: доступ к состоянию игры и рендеру из консоли.
window.__PDM__ = { game, render };

