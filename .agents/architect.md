# Architect Agent — профиль

Роль: выбор стека, структура модулей, контракты данных, PLAN.md.

Контекст проекта: физическая merge-головоломка (Suika-like) в космическом стиле,
процедурный Canvas 2D, zero-build JS ES-модули, платформа Яндекс Игры.

Контракты данных (ключевые):
- `Planet`: { id, level, x, y, vx, vy, r, isMerging, landed, spawnTime, shakeTimer }
- `World`: { planets: Planet[], width, height, gravity, lossLineY, lossTimer, combo, comboTime }
- `GameState`: LOADING | MENU | PLAYING | PAUSED | GAME_OVER
- `SDK`: init() -> { mock }, ready(), start(), stop(), pause/resume events,
  getData/setData, showRewardedVideo, showFullscreenAdv, lang
