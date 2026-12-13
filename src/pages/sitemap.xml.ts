import type { APIRoute } from 'astro';
import { getEvents, getMenuItems } from '../lib/pocketbase';
import { env } from '../lib/env';

export const prerender = false;

const staticPaths: Array<{ path: string; priority: string; changefreq: string; lastmod?: string }> = [
  { path: '/', priority: '1.0', changefreq: 'weekly' },
  { path: '/menu', priority: '0.9', changefreq: 'weekly' },
  { path: '/afisha', priority: '0.8', changefreq: 'weekly' },
  { path: '/booking', priority: '0.8', changefreq: 'monthly' },
  { path: '/about', priority: '0.6', changefreq: 'yearly' },
  { path: '/contacts', priority: '0.7', changefreq: 'yearly' },
  { path: '/reviews', priority: '0.6', changefreq: 'weekly' },
  { path: '/legal/privacy', priority: '0.3', changefreq: 'yearly' },
  { path: '/legal/consent', priority: '0.3', changefreq: 'yearly' },
  { path: '/legal/offer', priority: '0.3', changefreq: 'yearly' },
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const GET: APIRoute = async ({ url }) => {
  const origin = (env('SITE_URL') ?? url.origin).replace(/\/$/, '');
  const today = new Date().toISOString().slice(0, 10);

  let menuPaths: { path: string; priority: string; changefreq: string; lastmod?: string }[] = [];
  let eventPaths: { path: string; priority: string; changefreq: string; lastmod?: string }[] = [];

  try {
    const items = await getMenuItems();
    menuPaths = items
      .filter((item) => item.available)
      .map((item) => ({
        path: `/menu/${item.slug}`,
        priority: '0.5',
        changefreq: 'monthly',
      }));
  } catch (error) {
    console.error('[sitemap] menu items unavailable', error);
  }

  try {
    const events = await getEvents();
    eventPaths = events
      .filter((event): event is typeof event & { startsAt: string } => typeof event.startsAt === 'string')
      .map((event) => ({
        path: `/afisha/${event.slug}`,
        priority: '0.6',
        changefreq: 'weekly',
        lastmod: new Date(event.startsAt).toISOString().slice(0, 10),
      }));
  } catch (error) {
    console.error('[sitemap] events unavailable', error);
  }

  const entries = [...staticPaths, ...menuPaths, ...eventPaths]
    .map(
      (entry) => `  <url>
    <loc>${escapeXml(origin + entry.path)}</loc>
    <lastmod>${entry.lastmod ?? today}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`,
    )
    .join('\n');

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
