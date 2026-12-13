# Корка — сайт ремесленной пекарни

Демонстрационный проект для портфолио: сайт пекарни и кофейни в московском
Артплее. Не шаблон на конструкторе — журнальная вёрстка, собственный хлебный
логотип, локальные шрифты и полная юридическая обвязка под РФ.

**Стек:** Astro 5 (SSR, `@astrojs/node`), Svelte 5 (Runes), Tailwind CSS 4,
PocketBase 0.23 как единый бэкенд (REST + JS-хуки), TypeScript.

> ⚠️ Реквизиты, контакты и цены — вымышленные. Перед боевым запуском замените их
> в `src/lib/site.ts`, проверьте юридические тексты и отправьте уведомление
> в Роскомнадзор (см. `DEPLOY.md`, раздел 8).

---

## Что внутри

| Раздел | Адрес | Комментарий |
| --- | --- | --- |
| Главная | `/` | Асимметричный hero, манифест, хиты, афиша, отзывы, карта |
| Меню | `/menu`, `/menu/[slug]` | Живые фильтры и поиск, состав, аллергены, КБЖУ |
| Афиша | `/afisha`, `/afisha/[slug]` | Ближайшее событие, расписание, прошедшие вечера |
| Бронирование | `/booking` | Форма + модалка с главной, honeypot, rate limit |
| О нас | `/about` | История, принципы, команда |
| Контакты | `/contacts` | Адрес, как добраться, схема парковки |
| Отзывы | `/reviews` | Оценки, распределение, форма отзыва |
| Документы | `/legal/privacy`, `/legal/consent`, `/legal/offer` | 152-ФЗ, согласие, шаблон оферты |
| Служебное | `/sitemap.xml`, `/robots.txt`, `/api/health`, `/404` | Динамические, без внешних CDN |

### Технические решения

- **Острова, а не SPA.** Svelte-компоненты подключаются точечно
  (`client:load`, `client:visible`); остальное — статический HTML с сервера.
- **Шрифты и иконки только локально.** Playfair Display и Inter лежат в
  `public/fonts/` (`.woff2`, кириллица + латиница). Никаких Google Fonts и
  зарубежных CDN — это и скорость, и требование локализации ассетов.
- **Внешние виджеты по клику.** Карта Яндекса и отзывы грузятся фасадом:
  до согласия пользователя IP не уходит наружу, страница открывается быстрее.
- **PocketBase — единственный бэкенд.** Схема и права описаны в
  `pocketbase/pb_schema.json`, логика бота, писем и дайджеста — в
  `pocketbase/pb_hooks/*.pb.js`.
- **Сайт живёт без базы.** Если PocketBase недоступен, страницы отдают контент
  из `src/lib/content.ts`, а форма брони показывает телефон вместо ошибки.

### Безопасность и 152-ФЗ

- Секреты только в переменных окружения; в клиентский бандл не попадают.
- Rate limit 5 заявок / 10 минут с одного IP, honeypot-поле, строгая проверка
  Origin для POST.
- Согласие на обработку ПДн — обязательный чекбокс (по умолчанию снят); факт
  согласия, время и версия политики пишутся в запись.
- CSP, `X-Frame-Options`, `nosniff`, `Referrer-Policy` — в `src/middleware.ts`.
- Публичная запись в `bookings` разрешена, чтение — нет; отзывы видны только
  после модерации.

---

## Локальный запуск

Нужны Node.js 22+ и PocketBase 0.23+.

```bash
npm ci
cp .env.example .env        # Windows: copy .env.example .env
```

PocketBase (в отдельном терминале):

```bash
cd pocketbase
./pocketbase superuser upsert admin@korka.bakery 'придумайте-пароль-10+'
./pocketbase serve --http=127.0.0.1:8090
```

Схема и демо-контент:

```bash
node scripts/import-schema.mjs   # или вручную: Settings → Import collections
node pocketbase/seed.mjs         # PB_ADMIN_EMAIL / PB_ADMIN_PASSWORD из .env
```

Сайт:

```bash
npm run dev        # http://localhost:4321
npm run check      # типы и разметка Astro
npm run build      # сборка SSR
npm start          # запуск собранного сервера
```

Админка PocketBase — `http://127.0.0.1:8090/_/`. В продакшене она закрывается
прокси, Basic Auth и allowlist по IP (`DEPLOY.md`, раздел 6).

---

## Деплой на Render.com

В репозитории лежит `render.yaml` — Render прочитает его сам при подключении.
Внутри одного Docker-контейнера поднимаются PocketBase (только на loopback) и
Astro; наружу открыт один порт.

### Три шага

1. **New → Blueprint** на [dashboard.render.com](https://dashboard.render.com),
   выберите этот репозиторий. Render найдёт `render.yaml` и создаст сервис.
2. В карточке сервиса откройте **Environment** и заполните `SITE_URL`
   (`https://<имя-сервиса>.onrender.com`), `PB_ADMIN_EMAIL`, `PB_ADMIN_PASSWORD`.
   Telegram и SMTP можно оставить пустыми — сайт работает и без них.
3. Нажмите **Manual Deploy → Deploy latest commit** и дождитесь Health Check
   на `/api/health`.

### Что важно знать про бесплатный план

- Файловая система эфемерная: данные PocketBase стираются при каждом
  передеплое, но `docker-entrypoint.sh` заново импортирует схему и контент.
  Для постоянного хранения перейдите на план `starter`, поднимите диск и
  раскомментируйте блок `disk:` в `render.yaml`.
- Сервис засыпает после 15 минут простоя; первый запрос после сна занимает
  около минуты.
- Регион в конфиге — `frankfurt` (Render не имеет площадок в РФ). Для боевого
  проекта с персональными данными используйте российский хостинг —
  инструкция в `DEPLOY.md`.

### Переменные окружения

| Переменная | Обязательна | Назначение |
| --- | --- | --- |
| `SITE_URL` | да | Публичный адрес сайта (canonical, OG, sitemap) |
| `PB_ADMIN_EMAIL` / `PB_ADMIN_PASSWORD` | да | Суперпользователь PocketBase |
| `POCKETBASE_URL` | нет | По умолчанию `http://127.0.0.1:8090` |
| `PB_SKIP_SEED` | нет | `1` — не наполнять базу демо-контентом |
| `ENABLE_PB` | нет | `0` — не запускать PocketBase внутри контейнера |
| `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID` | нет | Уведомления о брони и кнопки подтверждения |
| `TELEGRAM_WEBHOOK_SECRET` | нет | Проверка заголовка вебхука Telegram |
| `SMTP_*`, `ADMIN_EMAIL` | нет | Дубль заявок и дайджест на почту |

Полный список с комментариями — в `.env.example`.

---

## Структура

```
src/
  components/     Header, Footer, BookingForm, MenuExplorer, MapFacade, …
  layouts/        BaseLayout (SEO, JSON-LD), LegalLayout
  lib/            content, site, pocketbase, validation, rateLimit, env, telegram
  pages/          страницы, API-роуты, sitemap.xml, robots.txt
  styles/         global.css — токены Tailwind 4 (@theme) и типографика
pocketbase/
  pb_schema.json  коллекции и правила доступа
  pb_hooks/       Telegram-бот, письма, утренний дайджест
  seed.mjs        идемпотентное наполнение базы
scripts/          снапшот контента, bootstrap PocketBase в контейнере
Dockerfile        сборка и запуск (Astro + PocketBase)
render.yaml       blueprint для Render.com
DEPLOY.md         ручной деплой на VPS: systemd, Caddy, бэкапы, РКН
```

---

## Лицензия

Код можно использовать как основу для собственных проектов. Фотографии и
название вымышлены; перед публикацией замените контент на реальный.

При адаптации под своё заведение начните с `src/lib/site.ts` — там собрано всё,
что меняется от проекта к проекту: название, адрес, часы, телефон, реквизиты.
