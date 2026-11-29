// e2e.mjs — E2E-тесты на CDP (Node + headless Brave), без внешних зависимостей.
// Запуск: node scripts/e2e.mjs   (нужен поднятый сервер на 127.0.0.1:8080)

import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ARTIFACTS = join(ROOT, 'test-artifacts');
const GAME_URL = 'http://127.0.0.1:8080';
const BRAVE = 'C:/Users/ucebn/AppData/Local/BraveSoftware/Brave-Browser/Application/brave.exe';
const PORT = 9333;

mkdirSync(ARTIFACTS, { recursive: true });

let failures = 0;
let screenshots = 0;
const consoleErrors = [];
const pageErrors = [];
const networkErrors = [];

function assert(cond, msg) {
  if (cond) console.log('  ✓ ' + msg);
  else { console.log('  ✗ ' + msg); failures++; }
}

class CDP {
  constructor(ws) { this.ws = ws; this.id = 0; this.pending = new Map(); this._events = []; this._waiters = []; }
  static async connect(url) {
    const ws = new WebSocket(url);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('ws connect error')); });
    const c = new CDP(ws);
    ws.onmessage = (e) => c._onMessage(e.data);
    return c;
  }
  _onMessage(data) {
    const m = JSON.parse(data);
    if (m.id && this.pending.has(m.id)) {
      const p = this.pending.get(m.id);
      this.pending.delete(m.id);
      m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result);
    } else if (m.method) {
      this._events.push(m);
      for (const w of this._waiters) {
        if (w.method === m.method) { this._waiters = this._waiters.filter(x => x !== w); w.resolve(m); }
      }
    }
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() { try { this.ws.close(); } catch (e) {} }
}

async function evaluate(cdp, expr) {
  const r = await cdp.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error('eval: ' + (r.exceptionDetails.text || 'err'));
  return r.result && r.result.value;
}

async function waitFor(cdp, expr, timeout = 12000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try { if (await evaluate(cdp, expr)) return true; } catch (e) {}
    await new Promise(r => setTimeout(r, 150));
  }
  return false;
}

async function click(cdp, x, y) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
}

async function screenshot(cdp, name) {
  const r = await cdp.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(ARTIFACTS, name + '.png'), Buffer.from(r.data, 'base64'));
  screenshots++;
  console.log('  [shot] ' + name + '.png');
}

async function setViewport(cdp, w, h) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: w, height: h, deviceScaleFactor: 1, mobile: w < 700, screenWidth: w, screenHeight: h,
  });
}

async function getWsUrl() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const list = await res.json();
      const page = list.find(t => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch (e) {}
    await new Promise(r => setTimeout(r, 200));
  }
  throw new Error('Brave debug port not ready');
}

async function main() {
  try {
    const r = await fetch(GAME_URL);
    if (!r.ok) throw new Error('HTTP ' + r.status);
  } catch (e) {
    console.log('✗ Сервер недоступен: ' + GAME_URL + ' (запустите: python -m http.server 8080 --bind 127.0.0.1)');
    process.exit(2);
  }

  rmSync(join(ARTIFACTS, '.brave-profile'), { recursive: true, force: true });
  const proc = spawn(BRAVE, [
    `--remote-debugging-port=${PORT}`, '--headless=new',
    '--no-first-run', '--no-default-browser-check', '--disable-gpu',
    '--user-data-dir=' + join(ARTIFACTS, '.brave-profile'),
    '--window-size=1280,720', '--autoplay-policy=no-user-gesture-required',
    'about:blank',
  ], { stdio: 'ignore' });

  try {
    const cdp = await CDP.connect(await getWsUrl());
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');
    await cdp.send('Network.enable');

    await setViewport(cdp, 1280, 720);
    await cdp.send('Page.navigate', { url: GAME_URL });
    const loaded = await waitFor(cdp, `!!window.__PDM__ && window.__PDM__.game.phase === 'menu'`, 15000);
    await new Promise(r => setTimeout(r, 800));

    console.log('\n[1] Загрузка и канвас');
    assert(loaded, 'игра загрузилась в фазу меню');
    assert(await evaluate(cdp, `document.getElementById('loading').classList.contains('hidden')`) === true, 'loading-оверлей скрыт');
    const colors = await evaluate(cdp, `(() => {
      const c = document.getElementById('game');
      const d = c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      const set = new Set();
      for (let i=0;i<d.length;i+=400) set.add((d[i]<<16)|(d[i+1]<<8)|d[i+2]);
      return set.size;
    })()`);
    assert(colors > 10, 'canvas рендерится (цветов=' + colors + ')');
    await screenshot(cdp, '01-menu-desktop');

    console.log('\n[2] Старт и сброс');
    await click(cdp, 640, 504);
    await waitFor(cdp, `window.__PDM__.game.phase === 'playing'`, 5000);
    assert(await evaluate(cdp, `window.__PDM__.game.phase === 'playing'`), 'старт кликом по Play');
    await evaluate(cdp, `window.__PDM__.game.drop(-40); window.__PDM__.game.drop(40); window.__PDM__.game.drop(0);`);
    await new Promise(r => setTimeout(r, 1200));
    const planets = await evaluate(cdp, `window.__PDM__.game.world.planets.length`);
    assert(planets >= 1, 'планеты падают и оседают (n=' + planets + ')');

    console.log('\n[3] Слияние и очки');
    await evaluate(cdp, `window.__PDM__.game.world.spawn(0, -20); window.__PDM__.game.world.spawn(0, -18);`);
    await new Promise(r => setTimeout(r, 1200));
    const score = await evaluate(cdp, `window.__PDM__.game.score`);
    const maxLevel = await evaluate(cdp, `window.__PDM__.game.maxLevel`);
    assert(score > 0, 'слияние начисляет очки (score=' + score + ')');
    assert(maxLevel >= 1, 'слияние повышает уровень планет (max=' + maxLevel + ')');

    console.log('\n[4] Пауза');
    await evaluate(cdp, `window.__PDM__.game.pause()`);
    await new Promise(r => setTimeout(r, 250));
    assert(await evaluate(cdp, `window.__PDM__.game.paused === true`), 'пауза включается');
    const wt1 = await evaluate(cdp, `window.__PDM__.game.world.time`);
    await new Promise(r => setTimeout(r, 500));
    const wt2 = await evaluate(cdp, `window.__PDM__.game.world.time`);
    assert(Math.abs(wt2 - wt1) < 0.01, 'физика заморожена на паузе');
    await screenshot(cdp, '02-pause');
    const prevSound = await evaluate(cdp, `window.__PDM__.game.soundOn`);
    await evaluate(cdp, `window.__PDM__.game.toggleSound()`);
    assert(await evaluate(cdp, `window.__PDM__.game.soundOn === ${!prevSound}`), 'звук переключается в паузе');
    await evaluate(cdp, `window.__PDM__.game.setLanguage('en')`);
    assert(await evaluate(cdp, `window.__PDM__.game.lang === 'en'`), 'язык переключается в паузе');
    await evaluate(cdp, `window.__PDM__.game.setLanguage('ru')`);
    await evaluate(cdp, `window.__PDM__.game.resume()`);
    await new Promise(r => setTimeout(r, 250));
    assert(await evaluate(cdp, `window.__PDM__.game.paused === false`), 'пауза снимается');

    console.log('\n[5] Esc-пауза');
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await new Promise(r => setTimeout(r, 250));
    assert(await evaluate(cdp, `window.__PDM__.game.paused === true`), 'Esc ставит паузу');
    await evaluate(cdp, `window.__PDM__.game.resume()`);

    console.log('\n[6] Уровни и сложность');
    await evaluate(cdp, `window.__PDM__.game.applyLevel(2)`);
    await new Promise(r => setTimeout(r, 250));
    assert(await evaluate(cdp, `window.__PDM__.game.levelIdx === 2`), 'переход на уровень 3');
    assert(await evaluate(cdp, `window.__PDM__.game.bannerTimer > 0`), 'баннер уровня активен');
    const grav = await evaluate(cdp, `window.__PDM__.game.world.gravityScale`);
    assert(grav > 1.04, 'гравитация возросла (gravity=' + grav.toFixed(3) + ')');
    await new Promise(r => setTimeout(r, 900));
    await screenshot(cdp, '03-level3');

    console.log('\n[7] Мобильный экран');
    await setViewport(cdp, 390, 844);
    await new Promise(r => setTimeout(r, 500));
    await screenshot(cdp, '04-mobile');

    console.log('\n[8] Game Over и рестарт');
    await setViewport(cdp, 1280, 720);
    await new Promise(r => setTimeout(r, 300));
    await evaluate(cdp, `window.__PDM__.game.endGame()`);
    await new Promise(r => setTimeout(r, 300));
    assert(await evaluate(cdp, `window.__PDM__.game.phase === 'gameover'`), 'game over срабатывает');
    await screenshot(cdp, '05-gameover');
    await evaluate(cdp, `window.__PDM__.game.restart()`);
    await new Promise(r => setTimeout(r, 700));
    assert(await evaluate(cdp, `window.__PDM__.game.phase === 'playing'`), 'мгновенный рестарт');
    assert(await evaluate(cdp, `window.__PDM__.game.levelIdx === 0`), 'уровень сброшен на 1');
    assert(await evaluate(cdp, `window.__PDM__.game.score === 0`), 'очки сброшены');
    assert(await evaluate(cdp, `window.__PDM__.game.world.lossTimer === 0`), 'таймер линии сброшен');

    console.log('\n[9] Ошибки консоли/страницы/сети');
    for (const ev of cdp._events) {
      if (ev.method === 'Runtime.exceptionThrown') {
        const d = ev.params.exceptionDetails;
        const url = (d.stackTrace && d.stackTrace.callFrames && d.stackTrace.callFrames[0] && d.stackTrace.callFrames[0].url) || '';
        const desc = (d.exception && d.exception.description) || d.text || '';
        pageErrors.push(url + ' :: ' + desc);
      }
      if (ev.method === 'Log.entryAdded' && ev.params.entry && ev.params.entry.level === 'error') consoleErrors.push(ev.params.entry.text);
      if (ev.method === 'Runtime.consoleAPICalled' && ev.params.type === 'error') {
        for (const a of ev.params.args || []) if (a.value) consoleErrors.push(String(a.value));
      }
      if (ev.method === 'Network.loadingFailed') networkErrors.push((ev.params.errorText || '') + ' ' + (ev.params.requestId || ''));
      if (ev.method === 'Network.responseReceived' && ev.params.response && ev.params.response.status >= 400) {
        networkErrors.push(ev.params.response.status + ' ' + ev.params.response.url);
      }
    }
    // Внешний SDK Яндекса в офлайн/standalone-режиме и favicon — не ошибки игры.
    const isExternal = (s) => /yandex\.ru|games\/sdk|favicon|Failed to load resource|post message|appId|SDK environment/i.test(String(s));
    const realPage = pageErrors.filter(s => !isExternal(s)).length;
    const realConsole = consoleErrors.filter(s => !isExternal(s)).length;
    const realNet = networkErrors.filter(s => !isExternal(s)).length;
    if (realPage > 0) console.log('  page: ' + pageErrors.filter(s => !isExternal(s)).slice(0, 3).join(' | ').slice(0, 300));
    assert(realPage === 0, 'нет page errors (в моём коде) (' + realPage + ')');
    assert(realConsole === 0, 'нет игровых console.error (' + realConsole + ')');
    assert(realNet === 0, 'нет битых ресурсов/404 (' + realNet + ')');

    cdp.close();
  } finally {
    proc.kill();
  }

  console.log('\nИтого: скриншотов=' + screenshots + ', ошибок=' + failures);
  if (failures === 0) console.log('E2E: все тесты пройдены');
  else console.log('E2E: провалено проверок — ' + failures);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch(e => { console.error('E2E crashed:', e); process.exit(1); });

