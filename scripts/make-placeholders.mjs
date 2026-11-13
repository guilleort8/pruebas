/**
 * Genera las imágenes provisionales (placeholders) de src/assets/img/.
 * Solo hace falta volver a ejecutarlo si se quieren regenerar: npm run placeholders
 * Cuando haya fotos reales, se sustituyen los archivos y se actualiza src/data/images.ts.
 */
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const OUT = new URL('../src/assets/img/', import.meta.url);
await mkdir(OUT, { recursive: true });

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** Rama de hojas decorativa. */
const branch = (x, y, scale, rotate, color, opacity) => `
<g transform="translate(${x} ${y}) rotate(${rotate}) scale(${scale})" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" opacity="${opacity}">
  <path d="M0 0 C 40 -60, 60 -140, 50 -240"/>
  ${[0, 1, 2, 3, 4].map((i) => {
    const t = 30 + i * 42;
    const px = 10 + i * 9;
    return `<path d="M${px} ${-t} q -46 -8 -58 -46 q 44 0 58 46z"/><path d="M${px + 4} ${-t - 18} q 44 -14 52 -52 q -42 6 -52 52z"/>`;
  }).join('')}
</g>`;

/** Icono de plato con cubiertos. */
const plate = (cx, cy, r, color) => `
<g fill="none" stroke="${color}" stroke-width="${Math.max(3, r / 14)}" stroke-linecap="round">
  <circle cx="${cx}" cy="${cy}" r="${r}"/>
  <circle cx="${cx}" cy="${cy}" r="${r * 0.62}"/>
  <path d="M${cx - r * 1.55} ${cy - r * 0.8} v${r * 1.6} M${cx - r * 1.75} ${cy - r * 0.8} v${r * 0.5} q0 ${r * 0.25} ${r * 0.2} ${r * 0.25} q${r * 0.2} 0 ${r * 0.2} ${-r * 0.25} v${-r * 0.5}"/>
  <path d="M${cx + r * 1.6} ${cy + r * 0.8} v${-r * 1.6} q${-r * 0.3} ${r * 0.3} ${-r * 0.3} ${r * 0.9} h${r * 0.3}"/>
</g>`;

function card(w, h, title, subtitle = 'Foto pendiente') {
  const r = Math.min(w, h) * 0.17;
  const fs = Math.round(Math.min(w / (title.length * 0.5 + 2), h * 0.085));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <rect width="${w}" height="${h}" fill="#E4EADD"/>
  ${branch(w * 0.06, h * 1.02, w / 520, 18, '#3F5235', 0.22)}
  ${branch(w * 0.97, h * -0.02, w / 600, 195, '#3F5235', 0.18)}
  ${plate(w / 2, h * 0.4, r, '#3F5235')}
  <text x="${w / 2}" y="${h * 0.74}" text-anchor="middle" font-family="DejaVu Serif, Georgia, serif" font-weight="700" font-size="${fs}" fill="#2F3F28">${esc(title)}</text>
  <text x="${w / 2}" y="${h * 0.74 + fs * 1.1}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="${Math.round(fs * 0.5)}" fill="#3F5235">${esc(subtitle)}</text>
</svg>`;
}

function hero(w, h) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs><radialGradient id="g" cx="70%" cy="35%" r="80%"><stop offset="0" stop-color="#4E6542"/><stop offset="1" stop-color="#2A3923"/></radialGradient></defs>
  <rect width="${w}" height="${h}" fill="url(#g)"/>
  ${branch(w * 0.04, h * 1.05, 3.2, 20, '#A9B89A', 0.28)}
  ${branch(w * 0.98, h * -0.05, 3.4, 200, '#A9B89A', 0.24)}
</svg>`;
}

function og(w, h) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <rect width="${w}" height="${h}" fill="#FAF8F2"/>
  ${branch(70, h + 20, 2.2, 18, '#3F5235', 0.25)}
  ${branch(w - 60, -20, 2.4, 198, '#3F5235', 0.22)}
  <text x="${w / 2}" y="300" text-anchor="middle" font-family="DejaVu Serif, Georgia, serif" font-weight="700" font-size="150" fill="#3F5235">Barracu</text>
  <text x="${w / 2}" y="385" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="40" fill="#1A1A1A">Cocina tradicional y casera en Fuenlabrada</text>
  <text x="${w / 2}" y="450" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="30" fill="#3F5235">Raciones · Bocadillos · Tostajos · Hamburguesas</text>
</svg>`;
}

const files = [
  ['hero.png', hero(1920, 1280)],
  ['og.png', og(1200, 630)],
  ['flan.png', card(900, 900, 'Flan casero')],
  ...[
    ['combos', 'Combos'],
    ['productos-del-mar', 'Productos del mar'],
    ['ensaladas', 'Ensaladas'],
    ['huevos-rotos', 'Huevos rotos'],
    ['salchipapas', 'Salchipapas'],
    ['raciones', 'Raciones'],
    ['bocadillos', 'Bocadillos'],
    ['tostajos', 'Tostajos'],
    ['hamburguesas', 'Hamburguesas'],
    ['sandwiches', 'Sándwiches'],
    ['encargos', 'Encargos'],
  ].map(([slug, name]) => [`categoria-${slug}.png`, card(800, 600, name)]),
  ...[1, 2, 3, 4, 5, 6].map((n) => [`galeria-${n}.png`, card(800, 800, `Galería ${n}`)]),
];

for (const [name, svg] of files) {
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: name !== 'hero.png' }).toFile(fileURLToPath(new URL(name, OUT)));
  console.log('✓', name);
}
// Icono para móviles (apple-touch-icon)
const icon = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><rect width="180" height="180" fill="#FAF8F2"/><text x="90" y="134" text-anchor="middle" font-family="DejaVu Serif, Georgia, serif" font-weight="700" font-size="128" fill="#3F5235">B</text></svg>`;
await sharp(Buffer.from(icon)).png().toFile(fileURLToPath(new URL('../public/apple-touch-icon.png', import.meta.url)));
console.log('✓ apple-touch-icon.png');
