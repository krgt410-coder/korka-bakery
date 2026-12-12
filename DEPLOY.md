# Развёртывание и передача проекта

Инструкция для владельца и того, кто будет выкладывать сайт на сервер.
Требования законодательства РФ и правила безопасности — в `AGENTS.md`.

## 1. Что где лежит

```
my-cafe-site/
├─ src/                 Astro-приложение (SSR)
│  ├─ pages/            страницы + API (/api/booking, /api/review, sitemap, robots)
│  ├─ components/       Svelte-острова и Astro-компоненты
│  └─ lib/              site.ts (реквизиты), pocketbase.ts, validation.ts, consent.ts
├─ pocketbase/
│  ├─ pb_schema.json    схема коллекций и API-правила (импортируется один раз)
│  ├─ pb_hooks/         Telegram-бот, письма, утренний дайджест
│  └─ pb_data/          база и файлы PocketBase (НЕ в git)
├─ public/              шрифты, favicon, og-картинка
└─ .env.example         шаблон переменных окружения
```

## 2. Сервер

Требуется VPS в РФ (Timeweb Cloud, Selectel, Yandex Cloud и т. п.) — AGENTS.md, п. 4.
Минимум: 2 vCPU, 2 ГБ RAM, 20 ГБ SSD, Ubuntu 22.04/24.04.

```bash
# Node 22 LTS и Caddy (обратный прокси + автоматический HTTPS)
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
sudo apt install -y debian-keyring debian-archive-keyring apt-transport-https curl
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt update && sudo apt install -y caddy
```

## 3. Сборка

```bash
git clone <репозиторий> /srv/poluden && cd /srv/poluden
cp .env.example .env
nano .env                      # заполнить значения, см. п. 4
npm ci
npm run build                  # результат в dist/
```

Запуск Node-сервера (systemd, `/etc/systemd/system/poluden.service`):

```ini
[Unit]
Description=Poluden site
After=network.target

[Service]
Type=simple
WorkingDirectory=/srv/poluden
EnvironmentFile=/srv/poluden/.env
ExecStart=/usr/bin/node ./dist/server/entry.mjs
Restart=always
RestartSec=5
User=www-data

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload && sudo systemctl enable --now poluden
```

Порт по умолчанию — 4321 (`HOST=127.0.0.1 PORT=4321` можно добавить в `.env`).

## 4. Переменные окружения (`.env`)

| Переменная | Назначение |
|---|---|
| `SITE_URL` | Публичный адрес, например `https://poluden.ru` (без слэша) |
| `PUBLIC_SITE_URL` | То же значение, доступно клиенту |
| `POCKETBASE_URL` | Обычно `http://127.0.0.1:8090` |
| `POCKETBASE_ADMIN_EMAIL/PASSWORD` | Суперпользователь PocketBase |
| `TELEGRAM_BOT_TOKEN` | Токен от @BotFather |
| `TELEGRAM_CHAT_ID` | ID чата администраторов (`-100…`) |
| `TELEGRAM_WEBHOOK_SECRET` | Случайная строка, минимум 32 символа |
| `SMTP_HOST/PORT/USER/PASSWORD/FROM` | Почта для дублей заявок |
| `ADMIN_EMAIL` | Куда приходят письма и дайджест |
| `YOOKASSA_SHOP_ID/SECRET_KEY` | Резерв, сейчас не используется |

Сгенерировать секрет вебхука: `openssl rand -hex 24`.

## 5. PocketBase

```bash
cd /srv/poluden/pocketbase
# бинарник скачать с https://github.com/pocketbase/pocketbase/releases (linux_amd64)
./pocketbase superuser upsert admin@poluden.ru '<пароль>'
```

Импорт схемы (один раз, после первого старта):

```bash
./pocketbase serve --http=127.0.0.1:8090 &
TOKEN=$(curl -s -X POST http://127.0.0.1:8090/api/collections/_superusers/auth-with-password \
  -H 'Content-Type: application/json' \
  -d '{"identity":"admin@poluden.ru","password":"<пароль>"}' | jq -r .token)

curl -s -X PUT http://127.0.0.1:8090/api/collections/import \
  -H "Authorization: $TOKEN" -H 'Content-Type: application/json' \
  -d "{\"collections\": $(jq .collections pb_schema.json), \"deleteMissing\": false}"
```

Хуки из `pb_hooks/` подхватываются автоматически при старте. Telegram-webhook
регистрируется сам, если заданы `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`
и `SITE_URL`.

Тот же systemd-подход, что и для сайта (`ExecStart=/srv/poluden/pocketbase/pocketbase serve --http=127.0.0.1:8090`).

### Резервные копии

```bash
# ежедневно в 03:00
0 3 * * * tar czf /var/backups/pb-$(date +\%F).tar.gz -C /srv/poluden pocketbase/pb_data
```
Копии хранить не на том же сервере (например, в S3-совместимом хранилище в РФ).

## 6. Caddy: HTTPS, прокси и защита `/admin`

`/etc/caddy/Caddyfile`:

```caddy
poluden.ru {
    encode zstd gzip

    # Админка PocketBase: только свои IP + Basic Auth + запрет индексации
    @admin path /admin /admin/*
    handle @admin {
        @notAllowed not remote_ip 203.0.113.10 198.51.100.7   # ← вписать свои IP
        respond @notAllowed 403

        basicauth {
            owner $2a$14$ЗАМЕНИТЬ_НА_ХЕШ
        }
        header X-Robots-Tag "noindex, nofollow"
        uri strip_prefix /admin
        reverse_proxy 127.0.0.1:8090
    }

    # PocketBase API: наружу не отдаём
    @pbApi path /api/collections/* /_/*
    respond @pbApi 404

    reverse_proxy 127.0.0.1:4321
}
```

Хеш пароля: `caddy hash-password --plaintext '<пароль>'`.
Свои IP: `curl -s https://ifconfig.me` на рабочей машине.

Caddy сам получает и продлевает сертификат, а HTTP → HTTPS редиректит автоматически.

## 7. Чек-лист перед запуском

- [ ] Домен `.ru`/`.рф` и хостинг оформлены на то же ООО/ИП, что в подвале сайта.
- [ ] Реквизиты в `src/lib/site.ts` заменены на настоящие (сейчас демонстрационные).
- [ ] Телефон, адрес, часы работы, ссылки на карты — настоящие.
- [ ] `.env` заполнен, права `chmod 600 .env`, файл не попал в git.
- [ ] `npm run build` и `npx astro check` проходят без ошибок.
- [ ] Заявка с сайта доходит до PocketBase, в Telegram и на почту.
- [ ] Кнопки «Подтвердить»/«Отменить» в Telegram меняют статус брони.
- [ ] Утренний дайджест приходит в 08:00.
- [ ] `/admin` закрыт: без Basic Auth отдаёт 401, с чужого IP — 403.
- [ ] `robots.txt` содержит `Disallow: /admin`, `/sitemap.xml` открывается.
- [ ] Загружены настоящие фото блюд и афиши (WebP, через `astro:assets`).
- [ ] Шрифты и иконки только локальные, запросов к `fonts.googleapis.com` нет.

## 8. Что нужно сделать владельцу (законодательство РФ)

1. **Уведомление в Роскомнадзор** об обработке персональных данных — бесплатно,
   через Госуслуги, **до** начала приёма заявок. Штраф за работу без уведомления
   предусмотрен КоАП РФ.
2. **Политика и согласие** на сайте уже есть (`/legal/privacy`, `/legal/consent`),
   но тексты — шаблон. Перед запуском их стоит показать юристу и подставить
   настоящие реквизиты оператора. При изменении текста обновить
   `privacyVersion` в `src/lib/site.ts` — версия пишется в каждую заявку.
3. **Оферта** (`/legal/offer`) — шаблон для банкетов и депозитов. Проверить
   условия отмены и размер депозита.
4. **Cookie-баннер** уже реализован: внешние виджеты (Яндекс.Карты, отзывы, 2ГИС)
   грузятся только после согласия.
5. Данные гостей хранятся в РФ; передача за рубеж не настроена. Если появится
   зарубежный сервис (рассылки, CRM) — потребуется отдельное согласие и
   уведомление РКН.

## 9. Обновление сайта

```bash
cd /srv/poluden
git pull
npm ci
npm run build
sudo systemctl restart poluden
```

Схему PocketBase при изменении полей импортировать повторно тем же запросом
(п. 5) — существующие записи не удаляются при `deleteMissing: false`.
