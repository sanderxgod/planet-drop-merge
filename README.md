# Planet Drop Merge

Физическая головоломка с объединением планет (в духе Suika Game) в космическом стиле.
Игрок сбрасывает планеты в стакан; две одинаковые планеты при касании сливаются в более
крупную. Цель — набрать максимум очков и дойти до Солнца.

Вся графика рисуется процедурно на Canvas 2D, звук — Web Audio API. Без внешних ассетов
и без зависимостей (zero-build стек на чистых ES-модулях).

## Запуск

Требуется только браузер и (опционально) локальный сервер:

```bash
# Windows (PowerShell)
python -m http.server 8080 --bind 127.0.0.1
# или задача VS Code: "dev: локальный сервер (python)"
```

Затем откройте http://127.0.0.1:8080

> Также можно просто открыть `index.html` в браузере (ES-модули требуют http-сервер
> в некоторых браузерах, поэтому рекомендуется python-сервер).

## Сборка архива для Яндекс Игр

```bash
# PowerShell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/build-yandex.ps1
# или задача VS Code: "build: архив dist-yandex.zip"
```

Создаёт `dist-yandex.zip` с `index.html` в корне архива (без node_modules и исходников).

## Аудит модулей

```bash
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lint.ps1
```

## Тестирование

```bash
node scripts/selftest.mjs   # headless-тесты физики (11 тестов)
npm run test:e2e            # E2E на Playwright (нужен сервер и Chromium/Brave)
```

E2E-тесты (Playwright, headless) проверяют загрузку без ошибок, рендер канваса
(десктоп + мобильный), режимы сложности, сброс/слияние, Fever, спец-объекты, паузу
(кнопка + Esc), переходы уровней, стресс-тест физики и game over/рестарт, сохраняя
скриншоты в `test-artifacts/` (игнорируется Git).

## Структура

- `index.html`, `styles.css` — оболочка и стили.
- `src/config.js` — константы, баланс, уровни планет.
- `src/physics.js` — физический движок (sub-stepping, слияние, линия проигрыша).
- `src/state.js` — машина состояний, очки, комбо, очередь, бонусы.
- `src/render.js` — Canvas: адаптивный UI, процедурные планеты, эффекты.
- `src/particles.js`, `src/audio.js` — эффекты и звук.
- `src/sdk.js` — обёртка Yandex Games SDK + локальный мок.
- `src/i18n.js` — локализация RU/EN.

## Публикация

GitHub Actions автоматически публикует игру на GitHub Pages при пуше в ветку `main`
(см. `.github/workflows/deploy.yml`).

## Яндекс Игры

- SDK: `https://yandex.ru/games/sdk/v2` (с локальным моком при недоступности).
- Поддержаны: `LoadingAPI`, `GameplayAPI`, пауза/резюме, рекорд/настройки через player data,
  rewarded-реклама (бонусы) и межстраничная реклама (рестарт с кулдауном).
