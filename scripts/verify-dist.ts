/**
 * Revisa la web ya generada en dist/: que existen todas las páginas, que cada
 * una tiene title, canonical (barracu.es) y JSON-LD válido, y que no hay
 * enlaces internos rotos.
 *
 * Uso: npm run build && npm run verify:dist
 * (si se generó con BASE_PATH, hay que pasar la misma variable aquí)
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { business, openingHours, specialDays } from '../src/data/business';
import { categories } from '../src/data/menu';
import daily from '../src/data/menu-del-dia.json';
import { parseDailyMenus } from '../src/lib/dailyMenu';
import { DAY_KEYS, isoDate } from '../src/lib/openingHours';

const DIST = join(process.cwd(), 'dist');
const base = (process.env.BASE_PATH || '/').replace(/\/+$/, '');
const errors: string[] = [];

const pages = ['index', 'carta', 'contacto', '404', ...categories.map((c) => c.slug)];
const titles = new Map<string, string>();
const descriptions = new Map<string, string>();

/** ¿Cierra el bar ese día? */
const closedOn = (date: string) => { const s = specialDays.find((d) => d.date === date); return !(s ? s.hours : openingHours[DAY_KEYS[(new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7]!]); };

/** ¿Existe en dist/ el archivo al que apunta esta ruta interna? */
function resolves(pathname: string): boolean {
  if (base && !pathname.startsWith(base)) return false;
  const rel = decodeURIComponent(pathname.slice(base.length)).replace(/^\/+/, '');
  if (rel === '') return existsSync(join(DIST, 'index.html'));
  return existsSync(join(DIST, rel)) || existsSync(join(DIST, `${rel}.html`));
}

for (const page of pages) {
  const file = join(DIST, `${page}.html`);
  if (!existsSync(file)) {
    errors.push(`Falta dist/${page}.html`);
    continue;
  }
  const html = readFileSync(file, 'utf8');
  const route = page === 'index' ? '/' : `/${page}`;

  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  if (!title) errors.push(`${page}: sin <title>`);
  else if (titles.has(title)) errors.push(`${page}: title repetido con ${titles.get(title)}`);
  else titles.set(title, page);

  const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
  if (!description) errors.push(`${page}: sin meta description`);
  else if (descriptions.has(description)) errors.push(`${page}: description repetida con ${descriptions.get(description)}`);
  else descriptions.set(description, page);

  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if (canonical !== `${business.siteUrl}${route}`) errors.push(`${page}: canonical incorrecto (${canonical})`);

  const h1 = html.match(/<h1[\s>]/g)?.length ?? 0;
  if (h1 !== 1) errors.push(`${page}: tiene ${h1} H1 (debe tener 1)`);

  if (!/<html lang="es"/.test(html)) errors.push(`${page}: falta lang="es"`);

  if (!html.includes('<link rel="modulepreload"')) errors.push(`${page}: no se adelanta el programa principal (astro.config.mjs)`);

  // JSON-LD: debe poder leerse y usar siempre el dominio definitivo
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  const types: string[] = [];
  for (const [, json = ''] of blocks) {
    try {
      const data = JSON.parse(json);
      types.push(data['@type']);
      if (/github\.io/.test(json)) errors.push(`${page}: el JSON-LD contiene una dirección de pruebas`);
    } catch {
      errors.push(`${page}: JSON-LD no válido`);
    }
  }
  if (!types.includes('Restaurant')) errors.push(`${page}: falta el JSON-LD Restaurant`);
  if (page === 'carta' && !types.includes('Menu')) errors.push('carta: falta el JSON-LD Menu');
  if (categories.some((c) => c.slug === page)) {
    if (!types.includes('BreadcrumbList')) errors.push(`${page}: falta BreadcrumbList`);
    if (!types.includes('MenuSection')) errors.push(`${page}: falta MenuSection`);
  }
  if (/aggregateRating|"Review"/.test(html)) errors.push(`${page}: no debe llevar aggregateRating ni Review`);

  // Menú del día: los apuntados llevan su fecha y nunca la marca de ejemplo (si la llevaran, no se verían)
  if (page === 'index' || page === 'carta') {
    if (/data-daily-example="false"/.test(html)) errors.push(`${page}: un menú del día apuntado saldría como ejemplo`);
    for (const m of parseDailyMenus(daily)) if (m.fecha >= isoDate(new Date()) && !html.includes(`data-daily="${m.fecha}"`)) errors.push(`${page}: falta el menú del día ${m.fecha}`);
    for (const m of parseDailyMenus(daily)) if (m.fecha >= isoDate(new Date()) && closedOn(m.fecha)) errors.push(`${page}: hay menú del día apuntado para el ${m.fecha}, pero ese día está cerrado`);
    if (!html.includes('name="robots" content="noindex"') && html.includes('Platos de ejemplo')) errors.push(`${page}: los platos de ejemplo no pueden salir en la web definitiva`);
  }

  // Enlaces y archivos internos
  const refs = new Set<string>();
  for (const [, value = ''] of html.matchAll(/(?:href|src)="([^"]+)"/g)) refs.add(value);
  for (const [, set = ''] of html.matchAll(/(?:srcset|imagesrcset)="([^"]+)"/g)) {
    for (const part of set.split(',')) refs.add(part.trim().split(/\s+/)[0] ?? '');
  }
  for (const ref of refs) {
    if (/^#./.test(ref) && !html.includes(`id="${ref.slice(1)}"`)) errors.push(`${page}: el enlace "${ref}" no lleva a ninguna parte de la página`);
    if (!ref || /^(https?:|mailto:|tel:|#|data:)/.test(ref)) continue;
    const pathname = ref.split(/[?#]/)[0] ?? '';
    if (!pathname.startsWith('/')) errors.push(`${page}: ruta relativa "${ref}"`);
    else if (!resolves(pathname)) errors.push(`${page}: enlace roto "${ref}"`);
    else if (pathname.length > 1 && pathname.endsWith('/') && pathname !== `${base}/`) errors.push(`${page}: enlace con barra final "${ref}"`);
  }

  // Nada de terceros en la carga inicial
  for (const host of ['fonts.googleapis.com', 'fonts.gstatic.com', 'googletagmanager', 'google-analytics']) {
    if (html.includes(host)) errors.push(`${page}: carga recursos de ${host}`);
  }
  if (/<iframe/.test(html)) errors.push(`${page}: hay un iframe en la carga inicial`);
}

// Sitemap y robots
const sitemap = existsSync(join(DIST, 'sitemap-0.xml')) ? readFileSync(join(DIST, 'sitemap-0.xml'), 'utf8') : '';
if (!existsSync(join(DIST, 'sitemap-index.xml'))) errors.push('Falta sitemap-index.xml');
if (process.env.NOINDEX !== 'true' && !base && !sitemap.includes(`<loc>${business.siteUrl}`)) errors.push('El sitemap no usa el dominio definitivo');
if (sitemap.includes(`<loc>${business.siteUrl}`) && readFileSync(join(DIST, 'index.html'), 'utf8').includes('name="robots" content="noindex"')) errors.push('La web definitiva saldría oculta para Google: quitar NOINDEX');
if (!existsSync(join(DIST, 'frituras.html'))) errors.push('Falta la redirección de /frituras (dirección de la web anterior)');
if (/404/.test(sitemap)) errors.push('El sitemap incluye la 404');
const sitemapUrls = sitemap.match(/<loc>/g)?.length ?? 0;
if (sitemapUrls !== pages.length - 1) errors.push(`El sitemap tiene ${sitemapUrls} URLs (deberían ser ${pages.length - 1})`);
const robots = existsSync(join(DIST, 'robots.txt')) ? readFileSync(join(DIST, 'robots.txt'), 'utf8') : '';
if (!robots.includes(`Sitemap: ${business.siteUrl}/sitemap-index.xml`)) errors.push('robots.txt no apunta al sitemap de barracu.es');

if (errors.length) {
  console.error(`✗ ${errors.length} problema(s) en dist/:`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`✓ dist/ correcto: ${pages.length} páginas con title, description, canonical y JSON-LD válidos, sin enlaces rotos.`);
