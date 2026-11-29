// config/features.js — конфиги авторских механик: Fever, спец-объекты, мини-задания.

export const FEVER = {
  meterMax: 100,       // шкала заполнения
  gainPerMerge: 12,    // прирост за слияние
  decayPerSec: 8,      // затухание вне fever
  duration: 8,         // длительность fever, сек
  scoreMult: 2,        // множитель очков во время fever
  triggerCombo: 3,     // комбо, с которого fever-прирост усиливается
};

export const SPECIAL = {
  jokerChance: 0.06,        // шанс появления кометы-джокера в очереди
  blackHoleChance: 0.04,    // шанс появления мини-чёрной дыры
  jokerType: 'joker',
  blackHoleType: 'blackhole',
  blackHoleRadius: 14,      // визуальный радиус чёрной дыры
  blackHolePull: 160,       // радиус притяжения
  blackHoleAbsorbLevel: 2,  // поглощает планеты <= этого уровня
  blackHoleLife: 8,         // время жизни, сек
  blackHoleScore: 5,        // очки за поглощённую планету
};

// Метрики: combo | level | planet | score
export const QUESTS = [
  { id: 'combo4', ru: 'Комбо x4', en: 'Combo x4', target: 4, metric: 'combo' },
  { id: 'level3', ru: 'Дойти до уровня 3', en: 'Reach level 3', target: 3, metric: 'level' },
  { id: 'gasGiant', ru: 'Создать газовый гигант', en: 'Create a gas giant', target: 9, metric: 'planet' },
  { id: 'score600', ru: 'Набрать 600 очков', en: 'Score 600', target: 600, metric: 'score' },
  { id: 'combo6', ru: 'Комбо x6', en: 'Combo x6', target: 6, metric: 'combo' },
];

export const QUEST_COUNT = 3;             // сколько заданий за забег
export const QUEST_REWARD_FREE_SHAKES = 1; // награда: бесплатный заряд бонуса

export default { FEVER, SPECIAL, QUESTS, QUEST_COUNT, QUEST_REWARD_FREE_SHAKES };
