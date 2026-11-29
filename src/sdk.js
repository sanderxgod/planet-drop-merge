// sdk.js — безопасная обёртка Yandex Games SDK с локальным моком.
// - Инициализация YaGames.init() (если SDK доступен), иначе мок для ПК/хостинга.
// - LoadingAPI.ready(), GameplayAPI.start()/stop().
// - Пауза/резюме: game_api_pause/resume, visibilitychange, время показа рекламы.
// - Хранение: player.getData()/setData() с fallback в localStorage.
// - Реклама: showFullscreenAdv, showRewardedVideo.

const LS_BEST = 'pdm_best';
const LS_SOUND = 'pdm_sound';

let ysdk = null;
let mock = true;

// Агрегированное состояние паузы (по источникам, без двойного счёта).
let lifecyclePaused = false; // game_api_pause/resume + visibilitychange
let adShowing = false;
let lastPaused = false;

const listeners = { pause: [], resume: [] };

function emit(name) {
  const list = listeners[name] || [];
  for (const cb of list) cb();
}

function updatePause() {
  const should = lifecyclePaused || adShowing;
  if (should !== lastPaused) {
    lastPaused = should;
    emit(should ? 'pause' : 'resume');
  }
}

function onVisibilityChange() {
  lifecyclePaused = document.hidden;
  updatePause();
}

// --- локальное хранилище (fallback) --------------------------------------
function loadLocal() {
  let best = 0;
  let sound = true;
  try {
    const b = parseInt(localStorage.getItem(LS_BEST) || '0', 10);
    if (!Number.isNaN(b)) best = b;
    const s = localStorage.getItem(LS_SOUND);
    if (s !== null) sound = s === '1';
  } catch (e) { /* ignore */ }
  return { best, sound };
}

function saveLocal(data) {
  try {
    if (typeof data.best === 'number') localStorage.setItem(LS_BEST, String(Math.round(data.best)));
    if (typeof data.sound === 'boolean') localStorage.setItem(LS_SOUND, data.sound ? '1' : '0');
  } catch (e) { /* ignore */ }
}

// --- инициализация -------------------------------------------------------
export async function initSDK() {
  if (typeof window !== 'undefined' && typeof window.YaGames !== 'undefined') {
    try {
      ysdk = await window.YaGames.init();
      mock = false;

      // события жизненного цикла (могут отсутствовать у старых SDK)
      if (ysdk && typeof ysdk.on === 'function') {
        try {
          ysdk.on('game_api_pause', () => { lifecyclePaused = true; updatePause(); });
          ysdk.on('game_api_resume', () => { lifecyclePaused = false; updatePause(); });
        } catch (e) { /* ignore */ }
      }
    } catch (e) {
      ysdk = null;
      mock = true;
    }
  }

  // visibilitychange работает всегда (таб свернули/развернули)
  document.addEventListener('visibilitychange', onVisibilityChange);

  return mock;
}

export function isMock() { return mock; }

export function loadingReady() {
  try { ysdk?.features?.LoadingAPI?.ready?.(); } catch (e) { /* ignore */ }
}

export function gameplayStart() {
  try { ysdk?.features?.GameplayAPI?.start?.(); } catch (e) { /* ignore */ }
}

export function gameplayStop() {
  try { ysdk?.features?.GameplayAPI?.stop?.(); } catch (e) { /* ignore */ }
}

export function detectLang() {
  if (!mock && ysdk && ysdk.environment && ysdk.environment.i18n && ysdk.environment.i18n.lang) {
    return ysdk.environment.i18n.lang;
  }
  return (typeof navigator !== 'undefined' && navigator.language) || 'ru';
}

// --- данные игрока -------------------------------------------------------
export async function loadData() {
  if (!mock && ysdk) {
    try {
      const player = await ysdk.getPlayer();
      const d = (await player.getData()) || {};
      const best = Number(d.best) || 0;
      const sound = d.sound !== false;
      return { best, sound };
    } catch (e) { /* fallback ниже */ }
  }
  return loadLocal();
}

export async function saveData(data) {
  saveLocal(data);
  if (!mock && ysdk) {
    try {
      const player = await ysdk.getPlayer();
      await player.setData({ best: Math.round(data.best || 0), sound: !!data.sound });
    } catch (e) { /* ignore */ }
  }
}

// --- реклама -------------------------------------------------------------
export function showFullscreenAdv() {
  return new Promise((resolve) => {
    if (mock || !ysdk || !ysdk.adv || typeof ysdk.adv.showFullscreenAdv !== 'function') {
      resolve(false);
      return;
    }
    adShowing = true;
    updatePause();
    try {
      ysdk.adv.showFullscreenAdv({
        callbacks: {
          onClose: () => { adShowing = false; updatePause(); resolve(true); },
          onError: () => { adShowing = false; updatePause(); resolve(false); },
        },
      });
    } catch (e) {
      adShowing = false; updatePause(); resolve(false);
    }
  });
}

export function showRewardedVideo() {
  return new Promise((resolve) => {
    if (mock || !ysdk || !ysdk.adv || typeof ysdk.adv.showRewardedVideo !== 'function') {
      // мок: имитируем успешный показ без реальной задержки
      resolve(true);
      return;
    }
    adShowing = true;
    updatePause();
    let settled = false;
    const done = (rewarded) => {
      if (settled) return;
      settled = true;
      adShowing = false;
      updatePause();
      resolve(rewarded);
    };
    try {
      ysdk.adv.showRewardedVideo({
        callbacks: {
          onOpen: () => {},
          onRewarded: () => done(true),
          onClose: () => done(false),
          onError: () => done(false),
        },
      });
    } catch (e) {
      done(false);
    }
  });
}

// --- подписка на паузу/резюме -------------------------------------------
export function onPause(cb) { listeners.pause.push(cb); }
export function onResume(cb) { listeners.resume.push(cb); }

export default {
  initSDK, isMock, loadingReady, gameplayStart, gameplayStop,
  detectLang, loadData, saveData,
  showFullscreenAdv, showRewardedVideo, onPause, onResume,
};
