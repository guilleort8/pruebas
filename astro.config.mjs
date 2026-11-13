// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// La dirección donde se publica se lee de variables de entorno
// (definidas en .github/workflows/deploy.yml).
const site = process.env.SITE_URL || 'https://barracu.es';
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file', inlineStylesheets: 'always' },
  integrations: [
    sitemap({ filter: (page) => !/\/404(\.html)?\/?$/.test(page) }),
  ],
  vite: { plugins: [tailwindcss()] },
});
