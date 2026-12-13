#!/usr/bin/env node
/**
 * Импорт схемы коллекций из pocketbase/pb_schema.json.
 *
 * Запуск (PocketBase уже работает, суперпользователь создан):
 *   node scripts/import-schema.mjs
 *
 * Импорт не удаляет коллекции, которых нет в файле (deleteMissing: false),
 * поэтому запускать повторно безопасно.
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const schemaPath = join(here, '..', 'pocketbase', 'pb_schema.json');

const PB_URL = (process.env.POCKETBASE_URL || 'http://127.0.0.1:8090').replace(/\/$/, '');
const EMAIL = process.env.PB_ADMIN_EMAIL || 'admin@korka.bakery';
const PASSWORD = process.env.PB_ADMIN_PASSWORD || 'Korka2026!';

async function api(path, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${PB_URL}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: token } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  const payload = text ? JSON.parse(text) : null;
  if (!response.ok) {
    throw new Error(`${method} ${path} → ${response.status}: ${payload?.message ?? response.statusText}`);
  }
  return payload;
}

async function main() {
  const schema = JSON.parse(readFileSync(schemaPath, 'utf8'));

  const auth = await api('/api/collections/_superusers/auth-with-password', {
    method: 'POST',
    body: { identity: EMAIL, password: PASSWORD },
  });

  await api('/api/collections/import', {
    method: 'PUT',
    token: auth.token,
    body: { collections: schema.collections, deleteMissing: false },
  });

  const current = await api('/api/collections?perPage=200', { token: auth.token });
  console.log(`Коллекции: ${current.items.map((item) => item.name).join(', ')}`);
}

main().catch((error) => {
  console.error('Ошибка импорта:', error.message);
  process.exit(1);
});
