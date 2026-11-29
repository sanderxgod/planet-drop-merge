// audio.js — процедурные звуки через Web Audio API (без внешних файлов).
// Разблокировка аудиоконтекста по первому пользовательскому жесту.

let ctx = null;
let master = null;
let muted = false;

function ensureCtx() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.8;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

// Вызывается по первому клику/тапу.
export function unlock() {
  ensureCtx();
}

export function setMuted(m) {
  muted = !!m;
  if (master) master.gain.value = muted ? 0 : 0.8;
}

export function isMuted() {
  return muted;
}

// Простой тон с огибающей.
function tone(freq, duration, type = 'sine', vol = 0.3, delay = 0, slideTo = null) {
  if (muted) return;
  const c = ensureCtx();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(g);
  g.connect(master);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

// Шумовой "удар" (для сброса/столкновений).
function noiseBurst(duration = 0.12, vol = 0.25, delay = 0) {
  if (muted) return;
  const c = ensureCtx();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * duration));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const t = i / len;
    data[i] = (Math.random() * 2 - 1) * (1 - t) * (1 - t);
  }
  const src = c.createBufferSource();
  src.buffer = buf;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1200, t0);
  filter.frequency.exponentialRampToValueAtTime(200, t0 + duration);
  src.connect(filter);
  filter.connect(g);
  g.connect(master);
  src.start(t0);
}

// --- Звуковые события ----------------------------------------------------

export function playDrop() {
  tone(340, 0.16, 'sine', 0.18, 0, 160);
  noiseBurst(0.1, 0.16, 0.02);
}

// Слияние: приятный "звон" с высотой, растущей с уровнем.
export function playMerge(level = 0, combo = 1) {
  const lvlShift = Math.min(level, 15) / 12;
  const comboShift = Math.min(Math.max(0, combo - 1), 10) / 12;
  const base = 220 * Math.pow(2, lvlShift + comboShift);
  tone(base, 0.26, 'sine', 0.26, 0, base * 1.02);
  tone(base * 1.5, 0.32, 'triangle', 0.18, 0.04, base * 1.5);
  tone(base * 2, 0.38, 'sine', 0.1, 0.08, base * 2);
  noiseBurst(0.07, 0.1, 0);
}

export function playSupernova() {
  tone(60, 0.7, 'sawtooth', 0.3, 0, 40);
  noiseBurst(0.5, 0.35, 0.02);
  tone(880, 0.5, 'sine', 0.2, 0.05, 440);
}

export function playGameOver() {
  tone(330, 0.3, 'sine', 0.25, 0, 220);
  tone(220, 0.4, 'sine', 0.25, 0.25, 110);
}

export function playClick() {
  tone(600, 0.08, 'square', 0.12, 0, 500);
}

export function playShake() {
  for (let i = 0; i < 6; i++) {
    noiseBurst(0.08, 0.2, i * 0.05);
  }
  tone(120, 0.4, 'sawtooth', 0.12, 0, 60);
}

export function playReward() {
  const notes = [523, 659, 784, 1046];
  notes.forEach((f, i) => tone(f, 0.18, 'triangle', 0.2, i * 0.09));
}

export function playWarning() {
  tone(880, 0.12, 'square', 0.15, 0);
  tone(880, 0.12, 'square', 0.15, 0.18);
}

// Фанфара при переходе на новый уровень.
export function playFanfare() {
  const notes = [523, 659, 784, 1046, 1318];
  notes.forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, i * 0.09));
  tone(1568, 0.5, 'sine', 0.16, 0.45);
}

export function playPause() {
  tone(500, 0.12, 'sine', 0.18, 0, 360);
}

export function playEventWarn() {
  tone(660, 0.14, 'square', 0.13, 0);
  tone(660, 0.14, 'square', 0.13, 0.2);
}

// Fever-режим.
export function playFever() {
  const notes = [523, 659, 784, 1046, 1318, 1568];
  notes.forEach((f, i) => tone(f, 0.16, 'triangle', 0.2, i * 0.06));
}

// Комета-джокер.
export function playJoker() {
  tone(880, 0.18, 'sine', 0.2, 0, 1400);
  tone(1760, 0.3, 'sine', 0.14, 0.06, 2200);
}

// Поглощение чёрной дырой.
export function playAbsorb() {
  tone(300, 0.25, 'sawtooth', 0.16, 0, 80);
  noiseBurst(0.15, 0.12, 0);
}

// Выполнение задания.
export function playQuest() {
  const notes = [784, 1046, 1318];
  notes.forEach((f, i) => tone(f, 0.2, 'triangle', 0.2, i * 0.08));
}

export default {
  unlock, setMuted, isMuted,
  playDrop, playMerge, playSupernova, playGameOver,
  playClick, playShake, playReward, playWarning,
  playFanfare, playPause, playEventWarn,
  playFever, playJoker, playAbsorb, playQuest,
};
