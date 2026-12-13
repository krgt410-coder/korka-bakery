import type { APIRoute } from 'astro';
import { env } from '../lib/env';

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
  const origin = (env('SITE_URL') ?? url.origin).replace(/\/$/, '');

  const body = `User-agent: *
Disallow: /admin
Disallow: /admin/
Disallow: /_/
Disallow: /api/
Allow: /

# Служебные и приватные разделы закрыты от индексации.
User-agent: Yandex
Disallow: /admin
Disallow: /admin/
Disallow: /_/
Disallow: /api/
Allow: /

Sitemap: ${origin}/sitemap.xml
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
