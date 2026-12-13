#!/usr/bin/env node
/**
 * Наполнение PocketBase контентом пекарни «Корка».
 *
 * Два источника данных:
 *   1. pocketbase/pb_seed.json — снимок content.ts (нужен в Docker, где нет исходников);
 *   2. ../src/lib/content.ts — если запускаете из репозитория.
 *
 * Запуск (PocketBase уже работает):
 *   node pocketbase/seed.mjs
 *   PB_ADMIN_EMAIL=... PB_ADMIN_PASSWORD=... POCKETBASE_URL=... node pocketbase/seed.mjs
 *
 * Скрипт идемпотентный: записи ищутся по slug и обновляются, а не дублируются.
 */

import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));

async function loadContent() {
  const snapshot = join(here, 'pb_seed.json');
  if (existsSync(snapshot)) {
    const data = JSON.parse(readFileSync(snapshot, 'utf8'));
    return { menu: data.menu, events: data.events, reviews: data.reviews, source: 'pb_seed.json' };
  }

  // Нет снимка — читаем исходник (Node 22 умеет импортировать TS напрямую).
  const current = join(here, '..', 'src', 'lib', 'content.ts');
  if (!existsSync(current)) {
    throw new Error('Не найден ни pocketbase/pb_seed.json, ни src/lib/content.ts');
  }
  const module = await import(current);
  return {
    menu: module.menuSeed,
    events: module.eventSeed,
    reviews: module.reviewSeed,
    source: 'src/lib/content.ts',
  };
}

const PB_URL = (process.env.POCKETBASE_URL || 'http://127.0.0.1:8090').replace(/\/$/, '');
const EMAIL = process.env.PB_ADMIN_EMAIL || '';
const PASSWORD = process.env.PB_ADMIN_PASSWORD || '';
const PRIVACY_VERSION = '2026-01-01';

if (!EMAIL || !PASSWORD) {
  console.log('[seed] PB_ADMIN_EMAIL/PB_ADMIN_PASSWORD не заданы — наполнение пропущено.');
  console.log('[seed] Сайт покажет встроенный демо-контент из src/lib/content.ts.');
  process.exit(0);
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

/** Найти запись по slug или создать новую. */
async function upsert(token, collection, slug, data) {
  const filter = encodeURIComponent(`slug = "${slug}"`);
  const existing = await api(`/api/collections/${collection}/records?filter=${filter}&perPage=1`, {
    token,
  });

  if (existing.items.length > 0) {
    const id = existing.items[0].id;
    await api(`/api/collections/${collection}/records/${id}`, {
      method: 'PATCH',
      token,
      body: data,
    });
    return 'updated';
  }

  await api(`/api/collections/${collection}/records`, {
    method: 'POST',
    token,
    body: { ...data, slug },
  });
  return 'created';
}

async function main() {
  const content = await loadContent();
  console.log(`PocketBase: ${PB_URL}`);
  console.log(`Источник:   ${content.source}`);
  const token = await authenticate();
  console.log(`Авторизация: ${EMAIL}\n`);

  const stats = { created: 0, updated: 0 };

  for (const item of content.menu) {
    const result = await upsert(token, 'menu_items', item.slug, {
      title: item.title,
      category: item.category,
      description: item.description,
      composition: item.composition,
      allergens: item.allergens,
      weight: item.weight,
      price: item.price,
      is_hit: item.isHit,
      is_seasonal: item.isSeasonal,
      calories: item.calories ?? 0,
      protein: item.protein ?? 0,
      fat: item.fat ?? 0,
      carbs: item.carbs ?? 0,
      sort: item.sort,
      available: item.available,
    });
    stats[result] += 1;
    console.log(`  меню   ${result.padEnd(8)} ${item.slug}`);
  }

  for (const event of content.events) {
    const result = await upsert(token, 'events', event.slug, {
      title: event.title,
      subtitle: event.subtitle,
      description: event.description,
      starts_at: event.startsAt,
      ends_at: event.endsAt,
      price: event.price ?? 0,
      seats: event.seats ?? 0,
    });
    stats[result] += 1;
    console.log(`  афиша  ${result.padEnd(8)} ${event.slug}`);
  }

  // Отзывы не имеют slug — сверяем по автору и тексту.
  const reviews = await api('/api/collections/reviews/records?perPage=200', { token });
  for (const review of content.reviews) {
    const exists = reviews.items.some(
      (record) => record.author === review.author && record.text === review.text,
    );
    if (exists) {
      stats.updated += 1;
      console.log(`  отзыв  пропуск   ${review.author}`);
      continue;
    }
    await api('/api/collections/reviews/records', {
      method: 'POST',
      token,
      body: {
        author: review.author,
        text: review.text,
        rating: review.rating,
        visit_date: review.visitDate,
        approved: true,
        pd_consent: true,
        consent_timestamp: new Date().toISOString(),
        privacy_version: PRIVACY_VERSION,
        source: 'manual',
      },
    });
    stats.created += 1;
    console.log(`  отзыв  создан   ${review.author}`);
  }

  console.log(`\nГотово: создано ${stats.created}, обновлено ${stats.updated}.`);
}

main().catch((error) => {
  console.error('\nОшибка:', error.message);
  console.error('Проверьте, что PocketBase запущен и пароль суперпользователя верный.');
  process.exit(1);
});
