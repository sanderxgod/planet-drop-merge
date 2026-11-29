// make-assets.mjs — генерация промо-графики и скриншотов для Консоли Яндекс Игр.
// Запуск: node scripts/make-assets.mjs (нужен сервер 127.0.0.1:8080)
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const REL = join(ROOT, 'release');
const GAME_URL = 'http://127.0.0.1:8080';
const BRAVE = 'C:/Users/ucebn/AppData/Local/BraveSoftware/Brave-Browser/Application/brave.exe';

mkdirSync(REL, { recursive: true });

async function main() {
  const browser = await chromium.launch({ executablePath: BRAVE, headless: true });
  const page = await browser.newPage({ viewport: { width: 512, height: 512 } });
  await page.goto(GAME_URL, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__PDM__ && window.__PDM__.game.phase === 'menu', null, { timeout: 15000 });
  await page.waitForTimeout(400);

  const setScene = (scene, levelIdx = 4) => page.evaluate(({ scene, levelIdx }) => {
    const g = window.__PDM__.game;
    g.startGame();
    if (levelIdx > 0) g.applyLevel(levelIdx);
    window.__PDM__.render.setPromo({ on: true, scene });
  }, { scene, levelIdx });

  // 1. Иконка 512x512
  await page.setViewportSize({ width: 512, height: 512 });
  await setScene([
    { level: 12, x: 256, y: 150, r: 95 },
    { level: 9, x: 140, y: 360, r: 60 },
    { level: 6, x: 385, y: 320, r: 52 },
    { level: 15, x: 256, y: 460, r: 40 },
    { level: 2, x: 80, y: 110, r: 24 },
    { level: 14, x: 430, y: 90, r: 42 },
  ], 4);
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(REL, 'icon_512x512.png') });

  // 2. Обложка 800x470
  await page.setViewportSize({ width: 800, height: 470 });
  await setScene([
    { level: 12, x: 170, y: 210, r: 85 },
    { level: 9, x: 540, y: 190, r: 62 },
    { level: 6, x: 360, y: 330, r: 48 },
    { level: 15, x: 700, y: 390, r: 42 },
    { level: 14, x: 650, y: 90, r: 46 },
    { level: 2, x: 100, y: 400, r: 24 },
  ], 5);
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(REL, 'cover_800x470.png') });

  // 3. Десктопные скриншоты (1280x720)
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.evaluate(() => {
    window.__PDM__.render.setPromo({ on: false });
    const g = window.__PDM__.game;
    g.startGame();
    g.drop(-60); g.drop(60); g.drop(0); g.drop(30); g.drop(-30);
  });
  await page.waitForTimeout(1600);
  await page.screenshot({ path: join(REL, 'screenshot_desktop_1.png') });

  await page.evaluate(() => {
    const g = window.__PDM__.game;
    g.applyLevel(5);
    g.drop(-40); g.drop(40); g.drop(0);
  });
  await page.waitForTimeout(1600);
  await page.screenshot({ path: join(REL, 'screenshot_desktop_2.png') });

  await page.evaluate(() => {
    const g = window.__PDM__.game;
    g.pause();
    g.world.reset();
    const tiers = [10, 11, 12, 13, 14, 15];
    tiers.forEach((lvl, i) => {
      const p = g.world.spawn(lvl, (i - 2.5) * 68);
      p.y = 200 + (i % 2) * 130;
      p.vy = 0; p.born = -999;
    });
  });
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(REL, 'screenshot_desktop_3.png') });
  await page.evaluate(() => window.__PDM__.game.resume());

  // 4. Мобильные скриншоты (720x1280)
  await page.setViewportSize({ width: 720, height: 1280 });
  await page.evaluate(() => {
    const g = window.__PDM__.game;
    g.startGame();
    g.drop(0); g.drop(-70); g.drop(70); g.drop(30);
  });
  await page.waitForTimeout(1600);
  await page.screenshot({ path: join(REL, 'screenshot_mobile_1.png') });

  await page.evaluate(() => {
    const g = window.__PDM__.game;
    g.applyLevel(3);
    g.drop(-40); g.drop(40);
  });
  await page.waitForTimeout(1600);
  await page.screenshot({ path: join(REL, 'screenshot_mobile_2.png') });

  await browser.close();
  console.log('Готово: промо-графика в release/');
}

main().catch((e) => { console.error('make-assets crashed:', e); process.exit(1); });
