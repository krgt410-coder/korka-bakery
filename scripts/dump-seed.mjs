/**
 * Выгружает контент из src/lib/content.ts в pocketbase/pb_seed.json.
 *
 * Зачем: в Docker-образ попадает только dist/, а начальное наполнение
 * PocketBase нужно в рантайме. JSON-снимок избавляет от компиляции TS в контейнере.
 *
 * Запуск: node scripts/dump-seed.mjs
 */

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { menuSeed, eventSeed, reviewSeed } from '../src/lib/content.ts';

const here = dirname(fileURLToPath(import.meta.url));
const target = join(here, '..', 'pocketbase', 'pb_seed.json');

const payload = {
  generatedAt: new Date().toISOString(),
  menu: menuSeed,
  events: eventSeed,
  reviews: reviewSeed,
};

writeFileSync(target, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
console.log(
  `pb_seed.json: ${menuSeed.length} блюд, ${eventSeed.length} событий, ${reviewSeed.length} отзывов`,
);
