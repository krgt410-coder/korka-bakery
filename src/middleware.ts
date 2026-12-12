/**
 * Безопасные заголовки для всех ответов SSR (AGENTS.md, п.3).
 * CSP разрешает только собственные ассеты и домены Яндекс.Карт/виджетов.
 */

import { defineMiddleware } from 'astro:middleware';

const CSP = [
  "default-src 'self'",
  // Astro вставляет инлайновые стили для островов; скрипты — только свои.
  "script-src 'self' 'unsafe-inline' https://yandex.ru https://yastatic.net https://api-maps.yandex.ru",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://yandex.ru https://*.yandex.ru https://*.yandex.net https://*.2gis.ru",
  "font-src 'self'",
  "connect-src 'self' https://yandex.ru https://*.yandex.net",
  "frame-src 'self' https://yandex.ru https://*.yandex.ru https://*.2gis.ru",
  "media-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  'upgrade-insecure-requests',
].join('; ');

export const onRequest = defineMiddleware(async (context, next) => {
  const response = await next();

  const headers = response.headers;
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'SAMEORIGIN');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  headers.set('Content-Security-Policy', CSP);

  if (context.url.pathname.startsWith('/admin')) {
    headers.set('X-Robots-Tag', 'noindex, nofollow');
  }

  return response;
});
