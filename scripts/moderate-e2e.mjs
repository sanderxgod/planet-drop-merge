// moderate-e2e.mjs — симуляция проверок модератора Яндекса (SDK-сценарии, локали, разрешения, архив).
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ARTIFACTS = join(ROOT, 'test-artifacts');
const UNZIP = join(ARTIFACTS, 'unzipped');
const BRAVE = 'C:/Users/ucebn/AppData/Local/BraveSoftware/Brave-Browser/Application/brave.exe';
const ZIP = join(ROOT, 'dist-yandex.zip');
const DEV_URL = 'http://127.0.0.1:8080';
const ZIP_URL = 'http://127.0.0.1:8081';

mkdirSync(ARTIFACTS, { recursive: true });

let failures = 0;
function assert(cond, msg) { if (cond) console.log('  ✓ ' + msg); else { console.log('  ✗ ' + msg); failures++; } }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const FAKE_SDK = `
window.__SDK = { handlers: {}, loadingReady: 0, gp: [], lang: 'ru', failPlayer: false, rwOpts: null, fsOpts: null };
window.YaGames = { init: async () => ({
  environment: { i18n: { get lang() { return window.__SDK.lang; } } },
  features: {
    LoadingAPI: { ready: () => { window.__SDK.loadingReady++; } },
    GameplayAPI: { start: () => { window.__SDK.gp.push('start'); }, stop: () => { window.__SDK.gp.push('stop'); } },
  },
  on: (ev, cb) => { (window.__SDK.handlers[ev] = window.__SDK.handlers[ev] || []).push(cb); },
  getPlayer: async () => { if (window.__SDK.failPlayer) throw new Error('no player'); return { getData: async () => ({}), setData: async () => {} }; },
  adv: { showFullscreenAdv: (o) => { window.__SDK.fsOpts = o; }, showRewardedVideo: (o) => { window.__SDK.rwOpts = o; } },
})};
`;

async function newPage(browser, viewport) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  const errs = { console: [], page: [], net: [] };
  page.on('console', (m) => { if (m.type() === 'error') errs.console.push(m.text()); });
  page.on('pageerror', (e) => errs.page.push(String(e)));
  page.on('requestfailed', (r) => errs.net.push((r.failure()?.errorText || '') + ' ' + r.url()));
  page.on('response', (r) => { if (r.status() >= 400) errs.net.push(r.status() + ' ' + r.url()); });
  await page.addInitScript(FAKE_SDK);
  await page.route('**/sdk.js', (route) => {
    const u = new URL(route.request().url());
    if (u.pathname === '/sdk.js') return route.fulfill({ contentType: 'application/javascript', body: '/* sdk stub */' });
    return route.continue();
  });
  return { page, ctx, errs };
}

async function main() {
  console.log('Распаковка dist-yandex.zip и сервер :8081…');
  rmSync(UNZIP, { recursive: true, force: true });
  mkdirSync(UNZIP, { recursive: true });
  await new Promise((res, rej) => {
    const p = spawn('powershell', ['-NoProfile', '-Command', `Expand-Archive -LiteralPath '${ZIP}' -DestinationPath '${UNZIP}' -Force`]);
    p.on('exit', (c) => (c === 0 ? res() : rej(new Error('unzip failed'))));
    p.on('error', rej);
  });
  const srv = spawn('python', ['-m', 'http.server', '8081', '--bind', '127.0.0.1', '--directory', UNZIP], { stdio: 'ignore' });
  await sleep(1500);

  const browser = await chromium.launch({ executablePath: BRAVE, headless: true });

  {
    const { page, errs } = await newPage(browser, { width: 1280, height: 720 });
    await page.goto(DEV_URL, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__PDM__ && window.__PDM__.game.phase === 'menu', null, { timeout: 15000 });
    await page.waitForTimeout(600);

    console.log('\n[1] SDK: LoadingAPI и подписки');
    assert(await page.evaluate(() => window.__SDK.loadingReady === 1), 'LoadingAPI.ready() ровно 1 раз');
    assert(await page.evaluate(() => (window.__SDK.handlers['game_api_pause'] || []).length === 1), 'подписка game_api_pause');
    assert(await page.evaluate(() => (window.__SDK.handlers['game_api_resume'] || []).length === 1), 'подписка game_api_resume');

    console.log('\n[2] Локали RU/EN');
    assert(await page.evaluate(() => window.__PDM__.game.lang === 'ru'), 'RU по умолчанию');
    await page.evaluate(() => window.__PDM__.game.setLanguage('en'));
    assert(await page.evaluate(() => window.__PDM__.game.lang === 'en'), 'переключение на EN');
    await page.evaluate(() => window.__PDM__.game.setLanguage('ru'));

    console.log('\n[3] game_api_pause / resume');
    await page.evaluate(() => window.__PDM__.game.startGame());
    await page.waitForTimeout(200);
    await page.evaluate(() => window.__SDK.handlers['game_api_pause'][0]());
    await page.waitForTimeout(150);
    assert(await page.evaluate(() => window.__PDM__.game.paused === true), 'game_api_pause -> пауза');
    assert(await page.evaluate(() => window.__SDK.gp.includes('stop')), 'GameplayAPI.stop вызван');
    await page.evaluate(() => window.__SDK.handlers['game_api_resume'][0]());
    await page.waitForTimeout(150);
    assert(await page.evaluate(() => window.__PDM__.game.paused === false), 'game_api_resume -> снятие паузы');

    console.log('\n[4] Ручная настройка звука сохраняется');
    await page.evaluate(() => window.__PDM__.game.toggleSound());
    assert(await page.evaluate(() => window.__PDM__.game.soundOn === false), 'звук выключен вручную');
    await page.evaluate(() => window.__SDK.handlers['game_api_pause'][0]());
    await page.evaluate(() => window.__SDK.handlers['game_api_resume'][0]());
    await page.waitForTimeout(100);
    assert(await page.evaluate(() => window.__PDM__.game.soundOn === false), 'после resume звук остаётся выключен');
    await page.evaluate(() => window.__PDM__.game.toggleSound());

    console.log('\n[5] Rewarded: награда только в onRewarded');
    await page.evaluate(() => { const g = window.__PDM__.game; g.world.reset(); g.world.spawn(0, 0); g.world.spawn(1, 40); g.world.spawn(5, -40); });
    await page.evaluate(() => { window.__PDM__.game.removeSmall(); });
    await page.waitForTimeout(100);
    assert(await page.evaluate(() => !!window.__SDK.rwOpts), 'showRewardedVideo вызван');
    await page.evaluate(() => window.__SDK.rwOpts.callbacks.onClose());
    await page.waitForTimeout(150);
    assert(await page.evaluate(() => window.__PDM__.game.world.planets.length === 3), 'onClose -> награда НЕ выдана');
    await page.evaluate(() => { window.__SDK.rwOpts = null; window.__PDM__.game.removeSmall(); });
    await page.waitForTimeout(100);
    await page.evaluate(() => window.__SDK.rwOpts.callbacks.onRewarded());
    await page.waitForTimeout(150);
    assert(await page.evaluate(() => window.__PDM__.game.world.planets.length === 1), 'onRewarded -> награда выдана');

    console.log('\n[6] Fullscreen onError');
    await page.evaluate(() => window.__PDM__.game.endGame());
    await page.evaluate(() => { window.__PDM__.game.restart(); });
    await page.waitForTimeout(100);
    assert(await page.evaluate(() => !!window.__SDK.fsOpts), 'showFullscreenAdv вызван');
    await page.evaluate(() => window.__SDK.fsOpts.callbacks.onError());
    await page.waitForTimeout(200);
    assert(await page.evaluate(() => window.__PDM__.game.phase === 'playing'), 'onError -> рестарт продолжается');

    console.log('\n[7] getPlayer ошибка -> localStorage');
    const prevSound7 = await page.evaluate(() => window.__PDM__.game.soundOn);
    await page.evaluate(() => { window.__SDK.failPlayer = true; window.__PDM__.game.toggleSound(); });
    await page.waitForTimeout(150);
    assert(await page.evaluate((p) => window.__PDM__.game.soundOn === !p, prevSound7), 'toggleSound работает при отказе getPlayer');

    console.log('\n[8] Ошибки (dev)');
    assert(errs.console.length === 0, '0 console.error (' + errs.console.length + ')');
    assert(errs.page.length === 0, '0 pageerror (' + errs.page.length + ')');
    assert(errs.net.length === 0, '0 сетевых ошибок (' + errs.net.length + ')');
    if (errs.console.length) console.log('   ' + errs.console.slice(0, 2).join(' | '));
    await page.context().close();
  }

  console.log('\n[9] Разрешения без скролла и ошибок');
  for (const vp of [{ w: 1920, h: 1080 }, { w: 1280, h: 720 }, { w: 1024, h: 768 }, { w: 390, h: 844 }, { w: 844, h: 390 }]) {
    const { page, errs } = await newPage(browser, { width: vp.w, height: vp.h });
    await page.goto(DEV_URL, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__PDM__ && window.__PDM__.game.phase === 'menu', null, { timeout: 15000 });
    await page.waitForTimeout(500);
    const noScroll = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && document.documentElement.scrollHeight <= window.innerHeight + 1);
    assert(noScroll, vp.w + 'x' + vp.h + ' без скролла');
    assert(errs.console.length === 0 && errs.page.length === 0 && errs.net.length === 0, vp.w + 'x' + vp.h + ' 0 ошибок');
    await page.context().close();
  }

  console.log('\n[10] Запуск из распакованного dist-yandex.zip');
  {
    const { page, errs } = await newPage(browser, { width: 1280, height: 720 });
    await page.goto(ZIP_URL, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__PDM__ && window.__PDM__.game.phase === 'menu', null, { timeout: 15000 });
    await page.waitForTimeout(500);
    const colors = await page.evaluate(() => {
      const c = document.getElementById('game');
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      const s = new Set();
      for (let i = 0; i < d.length; i += 400) s.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
      return s.size;
    });
    assert(colors > 10, 'архив запускается и рендерится (цветов=' + colors + ')');
    await page.evaluate(() => { const g = window.__PDM__.game; g.startGame(); g.drop(0); g.drop(40); g.drop(-40); });
    await page.waitForTimeout(1200);
    assert(await page.evaluate(() => window.__PDM__.game.world.planets.length >= 1), 'архив: планеты падают');
    assert(errs.console.length === 0 && errs.page.length === 0, 'архив: 0 ошибок');
    await page.context().close();
  }

  await browser.close();
  srv.kill();

  console.log('\nИтого: ошибок=' + failures);
  if (failures === 0) console.log('Модерация: все сценарии пройдены');
  else console.log('Модерация: провалено — ' + failures);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => { console.error('crashed:', e); process.exit(1); });

