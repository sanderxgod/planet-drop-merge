// make-videos.mjs — генерация промо-видео (вертикальное + горизонтальное) в MP4.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { readdirSync, mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import ffmpegPath from 'ffmpeg-static';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const REL = join(ROOT, 'release');
const GAME_URL = 'http://127.0.0.1:8080';
const BRAVE = 'C:/Users/ucebn/AppData/Local/BraveSoftware/Brave-Browser/Application/brave.exe';

function convert(webm, mp4) {
  execFileSync(ffmpegPath, [
    '-y', '-i', webm,
    '-c:v', 'libx264', '-crf', '23', '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart', '-an',
    mp4,
  ], { stdio: 'ignore' });
}

async function record(viewport, scriptFn) {
  const tmp = join(REL, `.tmp-${Math.random().toString(36).slice(2)}`);
  mkdirSync(tmp, { recursive: true });
  const browser = await chromium.launch({ executablePath: BRAVE, headless: true });
  const context = await browser.newContext({ viewport, recordVideo: { dir: tmp, size: viewport } });
  const page = await context.newPage();
  await page.goto(GAME_URL, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__PDM__ && window.__PDM__.game.phase === 'menu', null, { timeout: 15000 });
  await page.evaluate(() => window.__PDM__.game.setLanguage('ru'));

  await scriptFn(page);

  await context.close();
  await browser.close();
  const files = readdirSync(tmp).filter((f) => f.endsWith('.webm'));
  if (!files.length) { rmSync(tmp, { recursive: true, force: true }); throw new Error('no webm produced'); }
  return { webm: join(tmp, files[0]), tmp };
}

async function produce(viewport, mp4Name, scriptFn) {
  const { webm, tmp } = await record(viewport, scriptFn);
  convert(webm, join(REL, mp4Name));
  rmSync(tmp, { recursive: true, force: true });
  console.log('OK ' + mp4Name);
}

await produce({ width: 720, height: 1280 }, 'promo_vertical.mp4', async (page) => {
  await page.evaluate(() => {
    const g = window.__PDM__.game;
    g.startGame();
    g.applyLevel(2);
  });
  await page.waitForTimeout(400);
  for (let i = 0; i < 22; i++) {
    await page.evaluate((i) => window.__PDM__.game.drop((i % 5 - 2) * 70), i);
    await page.waitForTimeout(520);
    if (i === 12) {
      await page.evaluate(() => { const g = window.__PDM__.game; g.applyLevel(3); g.activateFever(); });
    }
  }
  await page.waitForTimeout(800);
});

await produce({ width: 1280, height: 720 }, 'promo_horizontal.mp4', async (page) => {
  await page.evaluate(() => {
    const g = window.__PDM__.game;
    g.startGame();
    g.applyLevel(3);
  });
  await page.waitForTimeout(400);
  for (let i = 0; i < 22; i++) {
    await page.evaluate((i) => window.__PDM__.game.drop((i % 5 - 2) * 90), i);
    await page.waitForTimeout(520);
    if (i === 10) {
      await page.evaluate(() => { const g = window.__PDM__.game; g.activateFever(); g.applyLevel(5); });
    }
  }
  await page.waitForTimeout(800);
});

console.log('DONE');
