/**
 * GET /api/health — проверка живости для Docker HEALTHCHECK и Render.
 * Показывает, доступен ли PocketBase, но не раскрывает его адрес и секреты.
 */

import type { APIRoute } from 'astro';
import { envOr } from '../../lib/env';

export const prerender = false;

export const GET: APIRoute = async () => {
  const pbUrl = envOr('POCKETBASE_URL', 'http://127.0.0.1:8090').replace(/\/+$/, '');
  let pocketbase = 'unknown';

  if (pbUrl) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    try {
      const response = await fetch(`${pbUrl}/api/health`, { signal: controller.signal });
      pocketbase = response.ok ? 'up' : 'down';
    } catch {
      pocketbase = 'down';
    } finally {
      clearTimeout(timer);
    }
  }

  return new Response(
    JSON.stringify({ ok: true, pocketbase, time: new Date().toISOString() }),
    {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    },
  );
};
