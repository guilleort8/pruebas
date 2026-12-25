// @ts-check
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// La dirección donde se publica se lee de variables de entorno
// (definidas en .github/workflows/deploy.yml).
const site = process.env.SITE_URL || 'https://barracu.es';
const base = process.env.BASE_PATH || '/';

/** Anuncia el programa principal al principio de cada página: los botones responden antes con mala cobertura. */
const adelantaScript = {
  name: 'adelanta-script',
  hooks: {
    'astro:build:done': async (/** @type {{ dir: URL }} */ { dir }) => {
      for (const file of (await readdir(dir)).filter((f) => f.endsWith('.html'))) {
        const path = new URL(file, dir), html = await readFile(path, 'utf8');
        const src = html.match(/<script type="module" src="([^"]+)"/)?.[1];
        if (src) await writeFile(path, html.replace('<link rel="preload"', `<link rel="modulepreload" fetchpriority="high" href="${src}"><link rel="preload"`));
      }
    },
  },
};

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'never',
  redirects: { '/frituras': `${base.replace(/\/$/, '')}/productos-del-mar` }, // dirección de la web anterior
  build: { format: 'file', inlineStylesheets: 'always' },
  integrations: [
    adelantaScript,
    sitemap({ filter: (page) => !/\/404(\.html)?\/?$/.test(page) }),
  ],
  vite: { plugins: [tailwindcss()], build: { cssTarget: ['ios15.4', 'chrome100', 'firefox100'] } }, // para iPhone con sistemas antiguos
});
