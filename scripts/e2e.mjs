// e2e.mjs — E2E-тесты на Playwright (headless Brave). Запуск: npm run test:e2e
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ARTIFACTS = join(ROOT, 'test-artifacts');
const GAME_URL = 'http://127.0.0.1:8080';
const BRAVE = 'C:/Users/ucebn/AppData/Local/BraveSoftware/Brave-Browser/Application/brave.exe';

mkdirSync(ARTIFACTS, { recursive: true });

let failures = 0;
function assert(cond, msg) { if (cond) console.log('  ✓ ' + msg); else { console.log('  ✗ ' + msg); failures++; } }

const consoleErrors = [];
const pageErrors = [];
const badRequests = [];

async function main() {
  try { const r = await fetch(GAME_URL); if (!r.ok) throw new Error('http'); }
  catch { console.log('✗ Сервер недоступен: ' + GAME_URL + ' (python -m http.server 8080)'); process.exit(2); }

  const browser = await chromium.launch({ executablePath: BRAVE, headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => pageErrors.push(String(e)));
  page.on('requestfailed', (r) => badRequests.push((r.failure()?.errorText || '') + ' ' + r.url()));
  page.on('response', (r) => { if (r.status() >= 400) badRequests.push(r.status() + ' ' + r.url()); });

  await page.goto(GAME_URL, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__PDM__ && window.__PDM__.game.phase === 'menu', null, { timeout: 15000 });
  await page.waitForTimeout(800);

  console.log('\n[1] Загрузка и канвас');
  assert(await page.evaluate(() => document.getElementById('loading').classList.contains('hidden')), 'loading скрыт');
  const colors = await page.evaluate(() => {
    const c = document.getElementById('game');
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    const s = new Set();
    for (let i = 0; i < d.length; i += 400) s.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
    return s.size;
  });
  assert(colors > 10, 'canvas рендерится (цветов=' + colors + ')');
  await page.screenshot({ path: join(ARTIFACTS, '01-menu.png') });

  console.log('\n[2] Старт и режим сложности');
  await page.mouse.click(640, 504);
  await page.waitForFunction(() => window.__PDM__.game.phase === 'playing', null, { timeout: 5000 });
  assert(await page.evaluate(() => window.__PDM__.game.phase === 'playing'), 'старт кликом по Play');
  const m0 = await page.evaluate(() => window.__PDM__.game.modeId);
  await page.evaluate(() => window.__PDM__.game.toggleMode());
  const m1 = await page.evaluate(() => window.__PDM__.game.modeId);
  assert(m0 !== m1, 'режим сложности переключается (' + m0 + '→' + m1 + ')');
  assert(await page.evaluate(() => window.__PDM__.game.scoreMult() > 1), 'хардкор даёт множитель очков');
  await page.evaluate(() => window.__PDM__.game.toggleMode());

  console.log('\n[3] Сброс, слияние, очки');
  await page.evaluate(() => { const g = window.__PDM__.game; g.drop(-40); g.drop(40); g.drop(0); });
  await page.waitForTimeout(1200);
  assert(await page.evaluate(() => window.__PDM__.game.world.planets.length >= 1), 'планеты падают');
  await page.evaluate(() => { const g = window.__PDM__.game; g.world.spawn(0, -20); g.world.spawn(0, -18); });
  await page.waitForTimeout(1200);
  assert(await page.evaluate(() => window.__PDM__.game.score > 0), 'слияние даёт очки');
  assert(await page.evaluate(() => window.__PDM__.game.maxLevel >= 1), 'уровень планет растёт');

  console.log('\n[4] Fever');
  await page.evaluate(() => { const g = window.__PDM__.game; g.feverMeter = 95; g.onMerge(1, 0, 0); });
  assert(await page.evaluate(() => window.__PDM__.game.feverActive === true), 'fever активируется за серию слияний');
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(ARTIFACTS, '02-fever.png') });

  console.log('\n[5] Спец-объекты');
  await page.evaluate(() => { const g = window.__PDM__.game; g.world.spawnSpecial('joker', 0); g.world.spawnSpecial('blackhole', 30); });
  await page.waitForTimeout(800);
  assert(await page.evaluate(() => window.__PDM__.game.world.planets.some(p => p.special)), 'спец-объекты появляются');
  await page.screenshot({ path: join(ARTIFACTS, '03-specials.png') });

  console.log('\n[6] Пауза');
  await page.evaluate(() => window.__PDM__.game.pause());
  await page.waitForTimeout(250);
  assert(await page.evaluate(() => window.__PDM__.game.paused === true), 'пауза включается');
  const t1 = await page.evaluate(() => window.__PDM__.game.world.time);
  await page.waitForTimeout(500);
  const t2 = await page.evaluate(() => window.__PDM__.game.world.time);
  assert(Math.abs(t2 - t1) < 0.01, 'физика заморожена');
  await page.screenshot({ path: join(ARTIFACTS, '04-pause.png') });
  await page.evaluate(() => window.__PDM__.game.resume());
  await page.waitForTimeout(200);

  console.log('\n[7] Esc-пауза');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  assert(await page.evaluate(() => window.__PDM__.game.paused === true), 'Esc ставит паузу');
  await page.evaluate(() => window.__PDM__.game.resume());

  console.log('\n[8] Уровни и сложность');
  await page.evaluate(() => window.__PDM__.game.applyLevel(4));
  await page.waitForTimeout(300);
  assert(await page.evaluate(() => window.__PDM__.game.levelIdx === 4), 'переход на 5-й уровень');
  assert(await page.evaluate(() => window.__PDM__.game.bannerTimer > 0), 'баннер уровня показан');
  const grav = await page.evaluate(() => window.__PDM__.game.world.gravityScale);
  assert(grav > 1.1, 'гравитация возросла (' + grav.toFixed(3) + ')');
  await page.waitForTimeout(900);
  await page.screenshot({ path: join(ARTIFACTS, '05-level5.png') });

  console.log('\n[9] Стресс-тест физики (макс. гравитация + аномалия)');
  const stable = await page.evaluate(() => {
    const g = window.__PDM__.game;
    g.applyLevel(8);
    g.eventType = 'gravityAnomaly';
    g.applyLevelModifiers();
    for (let i = 0; i < 50; i++) g.world.spawn(Math.floor(Math.random() * 7), (Math.random() * 2 - 1) * 120);
    for (let i = 0; i < 1800; i++) g.world.step(1 / 60);
    return g.world.planets.every(p => Math.abs(p.x) <= 173 && p.y + p.r <= 622);
  });
  assert(stable, 'планеты не вылетают за стакан при стрессе');

  console.log('\n[10] Мобильный экран');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(ARTIFACTS, '06-mobile.png') });

  console.log('\n[11] Game Over и рестарт');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__PDM__.game.endGame());
  await page.waitForTimeout(300);
  assert(await page.evaluate(() => window.__PDM__.game.phase === 'gameover'), 'game over срабатывает');
  await page.screenshot({ path: join(ARTIFACTS, '07-gameover.png') });
  await page.evaluate(() => window.__PDM__.game.restart());
  await page.waitForTimeout(600);
  assert(await page.evaluate(() => window.__PDM__.game.phase === 'playing' && window.__PDM__.game.levelIdx === 0 && window.__PDM__.game.score === 0), 'чистый рестарт со сбросом уровня');

  console.log('\n[12] Ошибки консоли/страницы/сети');
  const ext = (s) => /yandex\.ru|games\/sdk|favicon|Failed to load|post message|appId|SDK environment/i.test(String(s));
  const realConsole = consoleErrors.filter((s) => !ext(s));
  const realPage = pageErrors.filter((s) => !ext(s));
  const realNet = badRequests.filter((s) => !ext(s));
  assert(realConsole.length === 0, 'нет игровых console.error (' + realConsole.length + ')');
  assert(realPage.length === 0, 'нет pageerror (' + realPage.length + ')');
  assert(realNet.length === 0, 'нет битых ресурсов (' + realNet.length + ')');
  if (realConsole.length) console.log('    ' + realConsole.slice(0, 3).join(' | ').slice(0, 300));
  if (realPage.length) console.log('    ' + realPage.slice(0, 3).join(' | ').slice(0, 300));
  await browser.close();

  console.log('\nИтого: ошибок=' + failures);
  if (failures === 0) console.log('E2E: все тесты пройдены');
  else console.log('E2E: провалено — ' + failures);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch(e => { console.error('E2E crashed:', e); process.exit(1); });
