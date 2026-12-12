import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import svelte from '@astrojs/svelte';
import tailwindcss from '@tailwindcss/vite';

// SSR-режим: страницы и API-роуты рендерятся на сервере (см. AGENTS.md, п.1).
export default defineConfig({
  site: import.meta.env.SITE_URL ?? 'https://poluden.example',
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  integrations: [svelte()],
  server: { port: 4321 },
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
