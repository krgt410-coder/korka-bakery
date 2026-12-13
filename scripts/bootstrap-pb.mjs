#!/usr/bin/env node
/**
 * Инициализация PocketBase в контейнере: схема + демо-контент.
 *
 * Запускается из docker-entrypoint.sh после старта PocketBase и до старта Astro.
 * Безопасно гонять повторно: коллекции импортируются только при первом старте
 * (или при обновлении схемы), контент обновляется идемпотентно.
 */

import { readFileSync } from 'node:fs';

const PB_URL = (process.env.POCKETBASE_URL || 'http://127.0.0.1:8090').replace(/\/$/, '');
const SCHEMA_PATH = process.env.PB_SCHEMA_PATH || '/app/pocketbase/pb_schema.json';
const EMAIL = process.env.PB_ADMIN_EMAIL || '';
const PASSWORD = process.env.PB_ADMIN_PASSWORD || '';
const SKIP_SEED = process.env.PB_SKIP_SEED === '1';

const TIMEOUT_MS = 15_000;

function log(message) {
  console.log(`[bootstrap] ${message}`);
}

async function waitForPocketBase(attempts = 40) {
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(`${PB_URL}/api/health`, {
        signal: AbortSignal.timeout(2000),
      });
      if (response.ok) return true;
    } catch {
      // соседний процесс ещё поднимается
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return false;
}

async function api(path, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${PB_URL}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: token } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const text = await response.text();
  const payload = text ? JSON.parse(text) : null;
  if (!response.ok) {
    const detail = payload?.message || response.statusText;
    throw new Error(`${method} ${path} → ${response.status}: ${detail}`);
  }
  return payload;
}

async function authenticate() {
  const auth = await api('/api/collections/_superusers/auth-with-password', {
    method: 'POST',
    body: { identity: EMAIL, password: PASSWORD },
  });
  return auth.token;
}

async function importSchema(token) {
  const schema = JSON.parse(readFileSync(SCHEMA_PATH, 'utf8'));
  const current = await api('/api/collections?perPage=200', { token });
  const existing = new Set(current.items.map((collection) => collection.name));
  const missing = schema.collections.filter((collection) => !existing.has(collection.name));

  if (missing.length === 0) {
    log('схема уже на месте');
    return false;
  }

  await api('/api/collections/import', {
    method: 'PUT',
    token,
    body: { collections: schema.collections, deleteMissing: false },
  });
  log(`импортировано коллекций: ${schema.collections.length}`);
  return true;
}

async function main() {
  if (!EMAIL || !PASSWORD) {
    log('PB_ADMIN_EMAIL/PB_ADMIN_PASSWORD не заданы — схема и демо-контент не загружаются');
    log('сайт покажет встроенный контент из src/lib/content.ts');
    return;
  }

  if (!(await waitForPocketBase())) {
    throw new Error(`PocketBase не отвечает на ${PB_URL}/api/health`);
  }
  log(`PocketBase доступен: ${PB_URL}`);

  const token = await authenticate();
  log(`авторизация: ${EMAIL}`);

  await importSchema(token);

  if (SKIP_SEED) {
    log('PB_SKIP_SEED=1 — наполнение пропущено');
    return;
  }

  const { execFileSync } = await import('node:child_process');
  execFileSync(process.execPath, ['/app/pocketbase/seed.mjs'], {
    stdio: 'inherit',
    env: { ...process.env, POCKETBASE_URL: PB_URL },
  });
}

main().catch((error) => {
  console.error(`[bootstrap] ${error.message}`);
  // Не роняем контейнер: сайт умеет работать на офлайн-фолбэке из content.ts.
  console.error('[bootstrap] продолжаем без наполнения — проверьте настройки PocketBase');
});
