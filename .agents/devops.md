# DevOps Agent — профиль

Роль: скрипты сборки `dist-yandex.zip`, Git, GitHub Actions, деплой на GitHub Pages.

Требования:
- `scripts/build-yandex.ps1`: собирает `dist-yandex.zip` с `index.html` в корне архива,
  без node_modules и исходников (только index.html, styles.css, src/).
- `.github/workflows/deploy.yml`: автодеплой на GitHub Pages при пуше в `main`.
- `.gitignore`: node_modules/, dist/, dist-yandex.zip, .env, временные файлы.
- Git: инициализация, осмысленные коммиты после каждого этапа.
