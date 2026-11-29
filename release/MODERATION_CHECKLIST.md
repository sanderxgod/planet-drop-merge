# MODERATION_CHECKLIST — проверка готовности к публикации в Яндекс Игры

Вердикт Release Gate: **GO** ✅

## 1. Технические требования SDK
- [x] Игра — статический HTML5 (Canvas 2D), запускается с `index.html`.
- [x] `YaGames.init()` вызывается безопасно, с локальным моком при недоступности SDK.
- [x] `ysdk.features.LoadingAPI?.ready()` вызывается после загрузки.
- [x] `GameplayAPI.start()/stop()` при старте/паузе/проигрыше.
- [x] Пауза + отключение звука при `game_api_pause`/`game_api_resume`, `visibilitychange`,
      потере фокуса (`blur`) и во время показа рекламы.
- [x] Автоопределение языка через `ysdk.environment.i18n.lang` + fallback `navigator.language`.
- [x] Сохранение рекорда/настроек через `player.getData()`/`setData()` + fallback в `localStorage`.
- [x] Без `alert()`/`confirm()`/`prompt()`.

## 2. Внешние ресурсы
- [x] Без внешних CDN (шрифтов, библиотек, картинок) — только официальный SDK Яндекса.
- [x] Системные шрифты, вся графика процедурная на Canvas 2D, звук — Web Audio API.
- [x] Без ссылок на сторонние домены.

## 3. Архив `dist-yandex.zip`
- [x] `index.html` строго в корне архива.
- [x] Только относительные пути (`./src/...`, `./styles.css`).
- [x] Внутри нет `.agents/`, `test-artifacts/`, `release/`, `node_modules/`, source maps,
      скриптов тестов и конфигов сборки.
- [x] Размер ~35 КБ (13 + 3 файла конфигов = 15 файлов).

## 4. Игровой процесс и UX
- [x] Мгновенный рестарт без перезагрузки страницы.
- [x] Корректный `devicePixelRatio` и пересчёт координат при ресайзе.
- [x] Управление мышью и тачем; `touch-action: none`, отключены `user-select`, `contextmenu`,
      перетаскивание и скроллбары.
- [x] RU/EN переводы полные, текст не вылезает за кнопки.

## 5. Автотесты (Release Gate)
- [x] E2E Playwright (headless): 13 групп проверок, 0 ошибок `console.error`/`pageerror`/404.
- [x] Рендер на 1280×720, 1920×1080, 390×844, 360×640 и альбомной 844×390.
- [x] Стресс-тест физики (макс. гравитация + аномалия) — планеты не вылетают за стакан.
- [x] Вся цепочка 16 ступеней рендерится и корректно сливается; Big Bang работает.

## Что загрузить в консоль
1. Архив игры: `dist-yandex.zip`.
2. Иконка: `release/icon_512x512.png`.
3. Обложка: `release/cover_800x470.png`.
4. Скриншоты: `release/screenshot_desktop_*.png`, `release/screenshot_mobile_*.png`.
5. Тексты карточки: `release/STORE_LISTING.md` (название, описание RU/EN, теги, рейтинг 0+).
