// make-assets-extra.mjs — дополнительные скриншоты из игры (меню, fever, game over).
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const REL = join(ROOT, 'release');
const GAME_URL = 'http://127.0.0.1:8080';
const BRAVE = 'C:/Users/ucebn/AppData/Local/BraveSoftware/Brave-Browser/Application/brave.exe';

const browser = await chromium.launch({ executablePath: BRAVE, headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto(GAME_URL, { waitUntil: 'load' });
await page.waitForFunction(() => window.__PDM__ && window.__PDM__.game.phase === 'menu', null, { timeout: 15000 });
await page.waitForTimeout(500);
await page.evaluate(() => window.__PDM__.game.setLanguage('ru'));

// 1. Десктоп: меню
await page.setViewportSize({ width: 1280, height: 720 });
await page.evaluate(() => window.__PDM__.game.goToMenu());
await page.waitForTimeout(600);
await page.screenshot({ path: join(REL, 'screenshot_desktop_4.png') });

// 2. Десктоп: fever-режим
await page.evaluate(() => {
  const g = window.__PDM__.game;
  g.startGame();
  g.activateFever();
  g.applyLevel(3);
});
await page.waitForTimeout(300);
for (let i = 0; i < 6; i++) {
  await page.evaluate((i) => window.__PDM__.game.drop((i % 3 - 1) * 70), i);
  await page.waitForTimeout(250);
}
await page.waitForTimeout(900);
await page.screenshot({ path: join(REL, 'screenshot_desktop_5.png') });

// 3. Мобильный: меню
await page.setViewportSize({ width: 720, height: 1280 });
await page.evaluate(() => window.__PDM__.game.goToMenu());
await page.waitForTimeout(600);
await page.screenshot({ path: join(REL, 'screenshot_mobile_3.png') });

// 4. Мобильный: game over
await page.evaluate(() => {
  const g = window.__PDM__.game;
  g.startGame();
  g.addScore(640);
  g.applyLevel(4);
});
await page.waitForTimeout(300);
for (let i = 0; i < 5; i++) {
  await page.evaluate((i) => window.__PDM__.game.drop((i % 3 - 1) * 60), i);
  await page.waitForTimeout(250);
}
await page.evaluate(() => window.__PDM__.game.endGame());
await page.waitForTimeout(700);
await page.screenshot({ path: join(REL, 'screenshot_mobile_4.png') });

// 5. Мобильный: fever + высшие планеты
await page.evaluate(() => {
  const g = window.__PDM__.game;
  g.startGame();
  g.activateFever();
  g.applyLevel(5);
  g.pause();
  g.world.reset();
  const tiers = [8, 9, 10, 11, 12, 13];
  tiers.forEach((lvl, i) => {
    const p = g.world.spawn(lvl, (i - 2.5) * 60);
    p.y = 260 + (i % 3) * 150;
    p.vy = 0; p.born = -999;
  });
  g.resume();
});
await page.waitForTimeout(900);
await page.screenshot({ path: join(REL, 'screenshot_mobile_5.png') });

await browser.close();
console.log('Готово: дополнительные скриншоты в release/');
