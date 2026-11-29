// i18n.js — локализация RU/EN с автоопределением.

const RU = {
  title: 'Planet Drop Merge',
  tagline: 'Сбрасывай планеты и собирай Солнце!',
  play: 'Играть',
  restart: 'Заново',
  resume: 'Продолжить',
  score: 'Счёт',
  best: 'Рекорд',
  newBest: 'Новый рекорд!',
  gameOver: 'Игра окончена',
  next: 'Далее',
  chain: 'Цепочка эволюции',
  bonusShake: 'Встряхнуть',
  bonusRemoveSmall: 'Убрать мелочь',
  free: 'Бесплатно',
  ad: 'Реклама',
  combo: 'COMBO x{n}',
  goal: 'Соберите Солнце!',
  loading: 'Загрузка…',
  danger: 'Опасно!',
  soundOn: 'Звук: вкл',
  soundOff: 'Звук: выкл',
  pause: 'Пауза',
  paused: 'Пауза',
  mainMenu: 'В главное меню',
  sound: 'Звук',
  language: 'Язык',
  levelLabel: 'Уровень',
  nextLevel: 'До уровня',
  levelUp: 'УРОВЕНЬ {n}',
  eventIncoming: '{name} приближается!',
  modifier: '{name}',
  fever: 'FEVER!',
  questDone: 'Задание выполнено!',
  reward: '+1 бонус',
  joker: 'Комета-джокер',
  blackHole: 'Мини-чёрная дыра',
  quests: 'Задания',
  difficulty: 'Сложность',
  newPlanet: 'Открыта новая планета',
};

const EN = {
  title: 'Planet Drop Merge',
  tagline: 'Drop planets and build the Sun!',
  play: 'Play',
  restart: 'Restart',
  resume: 'Resume',
  score: 'Score',
  best: 'Best',
  newBest: 'New best!',
  gameOver: 'Game Over',
  next: 'Next',
  chain: 'Evolution chain',
  bonusShake: 'Shake',
  bonusRemoveSmall: 'Remove small',
  free: 'Free',
  ad: 'Ad',
  combo: 'COMBO x{n}',
  goal: 'Build the Sun!',
  loading: 'Loading…',
  danger: 'Danger!',
  soundOn: 'Sound: on',
  soundOff: 'Sound: off',
  pause: 'Pause',
  paused: 'Paused',
  mainMenu: 'Main menu',
  sound: 'Sound',
  language: 'Language',
  levelLabel: 'Level',
  nextLevel: 'To level',
  levelUp: 'LEVEL {n}',
  eventIncoming: '{name} incoming!',
  modifier: '{name}',
  fever: 'FEVER!',
  questDone: 'Quest complete!',
  reward: '+1 bonus',
  joker: 'Comet joker',
  blackHole: 'Mini black hole',
  quests: 'Quests',
  difficulty: 'Difficulty',
  newPlanet: 'New planet unlocked',
};

let lang = 'ru';

export function setLang(l) {
  lang = (l || '').toLowerCase().startsWith('en') ? 'en' : 'ru';
}

export function getLang() {
  return lang;
}

// Возвращает перевод по ключу, с подстановкой {n} и т.п.
export function t(key, params) {
  const dict = lang === 'en' ? EN : RU;
  let s = dict[key] ?? EN[key] ?? RU[key] ?? key;
  if (params) {
    for (const k of Object.keys(params)) {
      s = s.split('{' + k + '}').join(params[k]);
    }
  }
  return s;
}

export default { setLang, getLang, t };
