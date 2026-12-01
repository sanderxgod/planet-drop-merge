import { chromium } from 'playwright';

const REL = 'D:/YandexGames/planet-drop-merge/release';
const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
const page = browser.contexts().flatMap((c) => c.pages()).find((p) => p.url().includes('games.yandex.ru/console')) || browser.contexts().flatMap((c) => c.pages())[0];

const RU = {
  title: 'Planet Drop Merge',
  seo: 'Сбрасывай планеты, объединяй одинаковые и собери чёрную дыру! Уютная физическая головоломка в космосе.',
  desc: 'Planet Drop Merge — уютная физическая головоломка в космосе. Сбрасывай планеты в энергетический стакан: две одинаковые сливаются в более крупную. Пройди цепочку из 16 небесных тел — от метеорита до сверхмассивной чёрной дыры!\n\nОсобенности:\n• 16 ступеней эволюции: Метеорит → … → Солнце → Пульсар → Чёрная дыра.\n• 9 живых космических локаций с процедурными фонами.\n• Fever-режим (x2 очков), комбо, мини-задания, спец-объекты: Комета-джокер и Мини-чёрная дыра.\n• Режимы «Классика» и «Хардкор» с отдельным рекордом.\n• Бонусы: «Встряхнуть стакан» и «Убрать мелочь».',
  short: 'Сбрасывай планеты и собирай чёрную дыру!',
  how: 'ПК: двигайте мышь — прицел, клик — сброс.\nМобильные: нажмите и ведите пальцем, отпустите — сброс.\nДве одинаковые планеты сливаются в более крупную.\nНе давайте планетам держаться выше красной линии дольше 2 секунд.\nБонусы: «Встряхнуть» (1 раз бесплатно) и «Убрать мелочь».\nПауза — Esc / P или кнопка ⏸.',
  keywords: 'планеты, слияние, головоломка, космос, merger, physics, puzzle, space',
};

const EN = {
  title: 'Planet Drop Merge',
  seo: 'Drop planets, merge identical ones and build a black hole! A cozy space physics puzzle.',
  desc: 'Planet Drop Merge is a cozy space-themed physics puzzle. Drop planets into an energy glass: two identical ones merge into a bigger one. Follow a 16-step evolution chain — from a meteorite to a supermassive black hole!\n\nFeatures:\n• 16 evolution stages: Meteorite → … → Sun → Pulsar → Black hole.\n• 9 living space locations with procedural backgrounds.\n• Fever mode (x2 score), combos, mini-quests, special objects: Comet joker and Mini black hole.\n• Classic and Hardcore modes with separate best scores.\n• Bonuses: shake the glass and remove small planets.',
  short: 'Drop planets and build a black hole!',
  how: 'PC: move the mouse to aim, click to drop.\nMobile: press and drag with your finger, release to drop.\nTwo identical planets merge into a bigger one.\nDon\'t let planets stay above the red line for more than 2 seconds.\nBonuses: Shake (1 free) and Remove small.\nPause — Esc / P or the pause button.',
};

async function fillLang(lang) {
  await page.locator('input[name="title"]').fill(lang.title);
  await page.locator('textarea[name="seo-description"]').fill(lang.seo);
  await page.locator('textarea[name="description"]').fill(lang.desc);
  await page.locator('textarea[name="short-description"]').fill(lang.short);
  await page.locator('textarea[name="instruction"]').fill(lang.how);
  console.log('filled ' + (lang === RU ? 'RU' : 'EN'));
}

// RU
await fillLang(RU);
await page.locator('textarea[name="keywords"]').fill(RU.keywords);
console.log('keywords filled');

// графика
await page.locator('input[name="icon-field"]').setInputFiles(REL + '/icon_512x512.png');
console.log('icon uploaded');
await page.locator('input[name="cover-field"]').setInputFiles(REL + '/cover_800x470.png');
console.log('cover uploaded');
await page.locator('input[name="screenshots-desktop"]').setInputFiles([
  REL + '/screenshot_desktop_1.png',
  REL + '/screenshot_desktop_2.png',
  REL + '/screenshot_desktop_3.png',
]);
console.log('desktop screenshots uploaded');

// переключение на EN
const enBtn = page.locator('button', { hasText: 'Английский' }).first();
if (await enBtn.count()) { await enBtn.click(); await page.waitForTimeout(800); console.log('switched to EN'); }
await fillLang(EN);

console.log('DONE');
await browser.close();
