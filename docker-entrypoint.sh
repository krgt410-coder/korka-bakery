#!/bin/sh
# Запуск PocketBase и Astro в одном контейнере (см. README, раздел «Деплой»).
set -eu

ENABLE_PB="${ENABLE_PB:-1}"
PB_DATA_DIR="${PB_DATA_DIR:-/app/pocketbase/pb_data}"
PB_PORT="${PB_INTERNAL_PORT:-8090}"

if [ "$ENABLE_PB" = "1" ]; then
  mkdir -p "$PB_DATA_DIR" /app/pocketbase/pb_hooks

  # PocketBase слушает только loopback: наружу отдаёт Astro, админка — через прокси.
  echo "[entrypoint] PocketBase → 127.0.0.1:${PB_PORT}"
  /app/pocketbase/pocketbase serve \
    --http="127.0.0.1:${PB_PORT}" \
    --dir="$PB_DATA_DIR" \
    --hooksDir=/app/pocketbase/pb_hooks \
    --automigrate=1 \
    >/tmp/pocketbase.log 2>&1 &
  PB_PID=$!

  # Суперпользователь создаётся один раз; при повторном запуске команда обновляет пароль.
  if [ -n "${PB_ADMIN_EMAIL:-}" ] && [ -n "${PB_ADMIN_PASSWORD:-}" ]; then
    /app/pocketbase/pocketbase superuser upsert "$PB_ADMIN_EMAIL" "$PB_ADMIN_PASSWORD" \
      --dir="$PB_DATA_DIR" >/tmp/superuser.log 2>&1 || true
  fi

  # Схема + демо-контент. Ошибки не фатальны: сайт работает и на офлайн-фолбэке.
  node /app/scripts/bootstrap-pb.mjs || true

  # Если PocketBase упал — показываем лог и выходим, чтобы Render перезапустил сервис.
  if ! kill -0 "$PB_PID" 2>/dev/null; then
    echo "[entrypoint] PocketBase не запустился:"
    cat /tmp/pocketbase.log || true
    exit 1
  fi
else
  echo "[entrypoint] ENABLE_PB=0 — используем внешний POCKETBASE_URL"
fi

echo "[entrypoint] Astro → 0.0.0.0:${PORT:-4321}"
exec node /app/dist/server/entry.mjs
