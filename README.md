# Огород Караваевой — сайт для Cloudflare Pages

Многостраничный статический сайт: главная, тред, грядки, 3D-план участка, уход, страница 404.
Без бэкенда, без внешних CDN — только HTML, CSS и JS.

## Что где лежит

```
site/                 исходники (правите их)
  assets/             layout.html, навигация, подвал и секции страниц
  css/style.css       общие стили
  js/site.js          фильтр треда, счётчик полива, чек-лист, 3D-план
  _headers            заголовки безопасности и кеширования для Cloudflare
  _redirects          короткие адреса /thread, /beds, /plan, /care
  robots.txt, sitemap.xml
build-site.js         сборка site/ -> dist/
dist/                 готовый к публикации сайт (это и деплоите)
```

## Пересобрать после правок

```powershell
node build-site.js
```

## Публикация на Cloudflare Pages

### Вариант 1 — прямой загрузк�� (самый быстрый)

1. Откройте https://dash.cloudflare.com/ → **Workers & Pages** → **Create** → **Pages** → **Upload assets**.
2. Название проекта: `karavaeva`.
3. Перетащите **содержимое папки `dist`** (не саму папку), либо выберите её в диалоге.
4. **Deploy site**. Адрес будет вида `https://karavaeva.pages.dev`.

### Вариант 2 — через Wrangler

```powershell
npm i -g wrangler
wrangler login
wrangler pages project create karavaeva --production-branch main
wrangler pages deploy dist --project-name karavaeva
```

### Вариант 3 — из Git (автодеплой при каждом push)

1. Загрузите репозиторий на GitHub/GitLab.
2. Cloudflare Pages → **Connect to Git** → выберите репозиторий.
3. Build command: `node build-site.js`, Build output directory: `dist`.
4. **Save and Deploy**.

### Свой домен

Pages → ваш проект → **Custom domains** → **Set up a custom domain**.
Если домен уже в Cloudflare — DNS-запись создастся сама; иначе добавьте CNAME на `<project>.pages.dev`.

После смены домена поправьте адрес в трёх местах и пересоберите:
- `site/sitemap.xml` — все `<loc>`;
- `site/robots.txt` — `Sitemap:`;
- `build-site.js` — константа `SITE`.

## Проверка сборки

```powershell
node build-site.js
multitool-node --skill websites verify.cjs dist/index.html --actions actions-index.json
```

`dist/_headers` и `dist/_redirects` начинаются с подчёркивания — это служебные файлы Cloudflare, их нужно публиковать как есть.

## Ограничения

- Формы ничего не отправляют: полив и чек-лист хранятся в `localStorage` браузера посетителя.
- 3D-план — canvas-рисунок без WebGL и библиотек; размеры объектов иллюстративные.
