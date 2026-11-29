// selftest.mjs — headless-тест ядра физики (без браузера, запускается через Node).
// Проверяет: слияние, защиту от двойного слияния, сверхновую, линию проигрыша, бонусы.

import { createWorld } from '../src/physics.js';
import { WORLD, MAX_LEVEL } from '../src/config.js';

let failures = 0;
function assert(cond, msg) {
  if (cond) {
    console.log('  ✓ ' + msg);
  } else {
    console.log('  ✗ ' + msg);
    failures++;
  }
}

// 1. Два астероида сливаются в Луну (уровень 1)
{
  const events = [];
  const w = createWorld({ onMerge: (l) => events.push(l), onSupernova: () => events.push('nova'), onGameOver: () => {} });
  w.spawn(0, -20);
  w.spawn(0, -18); // радиус 9, дистанция 2 -> перекрытие
  for (let i = 0; i < 120; i++) w.step(1 / 120);
  assert(w.planets.length === 1 && w.planets[0].level === 1, 'два метеорита -> один астероид (level 1)');
  assert(events.length === 1 && events[0] === 1, 'событие onMerge(level 1) вызвано ровно один раз');
}

// 2. Разные уровни не сливаются
{
  const w = createWorld({ onMerge: () => {}, onSupernova: () => {}, onGameOver: () => {} });
  w.spawn(0, -20);   // level 0
  w.spawn(1, -18);   // level 1
  for (let i = 0; i < 120; i++) w.step(1 / 120);
  assert(w.planets.length === 2, 'разные уровни не сливаются');
}

// 3. Защита от двойного слияния: три астероида -> одна Луна + один астероид
{
  const events = [];
  const w = createWorld({ onMerge: (l) => events.push(l), onSupernova: () => {}, onGameOver: () => {} });
  w.spawn(0, -20);
  w.spawn(0, -17);
  w.spawn(0, -14);
  for (let i = 0; i < 120; i++) w.step(1 / 120);
  assert(w.planets.length === 2, '3 астероида -> 2 планеты (одна слилась, один остался)');
}

// 4. Планета оседает на дне (не проваливается сквозь стенку)
{
  const w = createWorld({ onMerge: () => {}, onSupernova: () => {}, onGameOver: () => {} });
  w.spawn(2, 0);
  for (let i = 0; i < 600; i++) w.step(1 / 120); // 5 секунд
  const p = w.planets[0];
  const resting = p && Math.abs(p.y + p.r - WORLD.height) < 2;
  assert(w.planets.length === 1 && resting, 'планета оседает на дне стакана');
}

// 5. Линия проигрыша: удерживаемая выше линии планета -> game over за ~2с
{
  const w = createWorld({ onMerge: () => {}, onSupernova: () => {}, onGameOver: () => {} });
  w.spawn(0, 0);
  const p = w.planets[0];
  p.landed = true;
  for (let i = 0; i < 250; i++) {
    p.y = 30; p.vy = 0; p.vx = 0;
    w.step(1 / 120);
  }
  assert(w.gameOver === true, 'удержание выше линии > 2с -> game over');
}

// 6. Свежесброшенная планета (не landed) выше линии не вызывает проигрыш
{
  const w = createWorld({ onMerge: () => {}, onSupernova: () => {}, onGameOver: () => {} });
  w.spawn(0, 0);
  for (let i = 0; i < 60; i++) w.step(1 / 120); // 0.5с падения
  assert(w.gameOver === false, 'несброшенная планета не считается для линии');
}

// 7. Большой взрыв: два последних объекта исчезают
{
  const events = [];
  const w = createWorld({ onMerge: () => {}, onSupernova: () => events.push('nova'), onGameOver: () => {} });
  w.spawn(MAX_LEVEL, -40);
  w.spawn(MAX_LEVEL, -30);
  for (let i = 0; i < 120; i++) w.step(1 / 120);
  assert(w.planets.length === 0, 'два последних объекта -> Большой взрыв (оба исчезают)');
  assert(events.length === 1 && events[0] === 'nova', 'событие onSupernova вызвано');
}

// 8. Бонусы: встряхивание задаёт импульсы, убрать мелочь удаляет уровни 0-1
{
  const w = createWorld({ onMerge: () => {}, onSupernova: () => {}, onGameOver: () => {} });
  w.spawn(0, 0);
  w.spawn(1, 40);
  w.spawn(3, -40);
  w.shake();
  let allMoved = w.planets.every((p) => p.vx !== 0 || p.vy !== 0);
  assert(allMoved, 'встряхивание придаёт импульс всем планетам');
  const removed = w.removeSmall();
  assert(removed.length === 2 && w.planets.length === 1 && w.planets[0].level === 3, '"убрать мелочь" удаляет уровни 0-1');
}

console.log(failures === 0 ? '\nВсе тесты пройдены.' : '\nПровалено тестов: ' + failures);
process.exit(failures === 0 ? 0 : 1);
