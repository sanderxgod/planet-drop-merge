import { chromium } from 'playwright';
const BRAVE = 'C:/Users/ucebn/AppData/Local/BraveSoftware/Brave-Browser/Application/brave.exe';
const browser = await chromium.launch({ executablePath: BRAVE, headless: true });

const urls = [
  'file:///D:/YandexGames/planet-drop-merge/index.html',
  'http://127.0.0.1:8080',
  'https://sanderxgod.github.io/planet-drop-merge/',
];
for (const url of urls) {
  const page = await browser.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('response', (r) => { if (r.status() >= 400) errors.push('HTTP ' + r.status() + ' ' + r.url()); });
  try {
    await page.goto(url, { waitUntil: 'load', timeout: 30000 });
    await page.waitForTimeout(2000);
    const state = await page.evaluate(() => {
      const pdm = window.__PDM__;
      return { hasPDM: !!pdm, phase: pdm && pdm.game ? pdm.game.phase : null, loadingHidden: document.getElementById('loading')?.classList.contains('hidden') ?? null };
    }).catch((e) => ({ evalError: String(e) }));
    console.log(JSON.stringify({ url, state, errors }));
  } catch (e) {
    console.log(JSON.stringify({ url, gotoError: String(e), errors }));
  }
  await page.close();
}
await browser.close();
process.exit(0);
