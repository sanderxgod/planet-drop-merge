# Yandex SDK & QA Agent — профиль

Роль: обёртка Yandex Games SDK с локальным моком, граничные случаи, аудит под модерацию.

Требования:
- `YaGames.init()` безопасно, локальный мок при недоступности SDK (ПК/личный хостинг).
- `LoadingAPI.ready()`, `GameplayAPI.start()/stop()`.
- Пауза/резюме: `game_api_pause`/`game_api_resume`, `visibilitychange`, время показа рекламы.
- Хранение рекорда/настроек: `player.getData()/setData()` с fallback в localStorage.
- Локализация RU/EN: `environment.i18n.lang`, fallback `navigator.language`.
- Аудит: без alert/confirm/prompt, корректный DPR, мгновенный рестарт без перезагрузки.
