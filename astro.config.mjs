import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import node from '@astrojs/node';
import svelte from '@astrojs/svelte';
import tailwindcss from '@tailwindcss/vite';

// Переменные читаем из окружения процесса и из .env (в этом порядке приоритета),
// чтобы `site` совпадал с реальным доменом и при сборке в Docker.
const fileEnv = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '');
const siteUrl = process.env.SITE_URL || fileEnv.SITE_URL || 'https://korka.bakery';

// SSR-режим: страницы и API-роуты рендерятся на сервере (см. AGENTS.md, п.1).
export default defineConfig({
  site: siteUrl,
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  integrations: [svelte()],
  server: { port: Number(process.env.PORT) || 4321, host: true },
  vite: {
    plugins: [tailwindcss()],
  },
  security: {
    // Проверка Origin для POST-запросов встроена в Astro 5; CSP и заголовки — в src/middleware.ts
    checkOrigin: true,
  },
  build: {
    inlineStylesheets: 'auto',
  },
});
