import { chromium } from 'playwright';
const REL = 'D:/YandexGames/planet-drop-merge';
const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
const page = browser.contexts().flatMap((c) => c.pages()).find((p) => p.url().includes('662346')) || browser.contexts().flatMap((c) => c.pages()).find((p) => p.url().includes('games.yandex.ru/console'));
if (!page) { console.log('no console page'); process.exit(0); }
await page.bringToFront();

const input = page.locator('input[name="archive"]').first();
console.log('archive input count=' + (await input.count()));
await input.setInputFiles(REL + '/dist-yandex.zip');
console.log('archive setInputFiles done');
await page.waitForTimeout(4000);

const saveBtn = page.locator('button', { hasText: 'Сохранить' }).first();
const saveDisabled = await saveBtn.isDisabled().catch(() => true);
console.log('save disabled=' + saveDisabled);
if (!saveDisabled) {
  await saveBtn.click();
  console.log('save clicked');
  await page.waitForTimeout(3000);
}

const out = await page.evaluate(() => {
  const body = document.body.innerText || '';
  const lines = body.split('\n').map((l) => l.trim()).filter(Boolean);
  const archIdx = lines.findIndex((l) => /архив/i.test(l));
  const arch = archIdx >= 0 ? lines.slice(archIdx, archIdx + 6) : [];
  const errors = lines.filter((l) => /ошибк|не удалось|невалидн|не загружен/i.test(l));
  return { arch, errors };
});
console.log(JSON.stringify(out));
process.exit(0);
