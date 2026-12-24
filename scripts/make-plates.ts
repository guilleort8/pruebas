/**
 * Dibuja los platos ilustrados de la web (vistos desde arriba) en src/assets/platos/
 * y la imagen para compartir en redes. Uso: npm run platos
 * Son ilustraciones propias, no fotos: cuando haya fotos reales, se añaden en src/data/images.ts.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const OUT = 'src/assets/platos';
mkdirSync(OUT, { recursive: true });

const C = {
  loza: '#FFFDF7', borde: '#E9E1CE', oliva: '#3F5235', hoja: '#6E8B4E', hojaClara: '#9DB56F',
  tomate: '#C8432B', tomateClaro: '#E0694A', yema: '#F2A922', clara: '#FFFFFF', patata: '#EDBE5C', patataOsc: '#D79C36',
  pan: '#D9964A', panOsc: '#B97430', miga: '#F6DFB0', carne: '#7A3F28', jamon: '#B8433A', jamonClaro: '#E39A88',
  rebozado: '#E0A03F', rebozadoOsc: '#BF7D26', gamba: '#EE8A62', gambaOsc: '#D2623C', limon: '#F6D44B', limonClaro: '#FBEA9A',
  queso: '#F5C445', cebolla: '#C9A0B4', hierro: '#2E2E2B', arroz: '#EFB93C', alioli: '#FFF3CF', negro: '#33241E',
};

let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const r = (a: number, b: number) => a + rnd() * (b - a);
const n = (v: number) => Math.round(v * 10) / 10;
const at = (x: number, y: number, rot: number, body: string, s = 1) =>
  `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(rot)})${s !== 1 ? ` scale(${n(s)})` : ''}">${body}</g>`;
const circ = (x: number, y: number, rad: number, fill: string, extra = '') =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(rad)}" fill="${fill}"${extra}/>`;
const blob = (rad: number, fill: string, wob = 0.12, pts = 9) => {
  const p = Array.from({ length: pts }, (_, i) => {
    const a = (i / pts) * Math.PI * 2;
    const d = rad * r(1 - wob, 1 + wob);
    return [Math.cos(a) * d, Math.sin(a) * d] as const;
  });
  let d = '';
  p.forEach((q, i) => {
    const nx = p[(i + 1) % pts]!;
    const mx = (q[0] + nx[0]) / 2, my = (q[1] + nx[1]) / 2;
    d += i === 0 ? `M${n((p[pts - 1]![0] + q[0]) / 2)} ${n((p[pts - 1]![1] + q[1]) / 2)}` : '';
    d += `Q${n(q[0])} ${n(q[1])} ${n(mx)} ${n(my)}`;
  });
  return `<path d="${d}Z" fill="${fill}"/>`;
};

// ---- Vajilla ----
const plate = (food: string, rim: string = C.oliva, zoom = 1.2) =>
  circ(200, 200, 188, C.borde) + circ(200, 200, 182, C.loza) +
  `<circle cx="200" cy="200" r="170" fill="none" stroke="${rim}" stroke-width="5"/>` +
  `<circle cx="200" cy="200" r="134" fill="#F3ECDB"/>` + circ(200, 202, 130, C.loza) + `<g transform="translate(200 200) scale(${zoom}) translate(-200 -200)">${food}</g>`;
const board = (food: string) =>
  `<rect x="22" y="78" width="356" height="244" rx="26" fill="#A8682F"/><rect x="22" y="72" width="356" height="242" rx="26" fill="#C98A4B"/>` +
  [112, 158, 214, 262].map((y) => `<path d="M40 ${y}q90 -9 170 2t150 -3" fill="none" stroke="#B77738" stroke-width="3"/>`).join('') +
  circ(350, 193, 11, '#8D5424') + food;
const svg = (body: string, w = 400, h = 400) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`;

// ---- Ingredientes ----
const ring = (s = 1) => `<circle r="${27 * s}" fill="none" stroke="${C.rebozadoOsc}" stroke-width="${17 * s}"/><circle r="${27 * s}" fill="none" stroke="${C.rebozado}" stroke-width="${12 * s}"/><path d="M${-22 * s} ${-16 * s}q${10 * s} ${-13 * s} ${24 * s} ${-11 * s}" stroke="#F3C877" stroke-width="${4 * s}" fill="none" stroke-linecap="round"/>`;
const fry = (l = 70) => `<rect x="${-l / 2}" y="-8" width="${l}" height="17" rx="3" fill="${C.patataOsc}"/><rect x="${-l / 2}" y="-8" width="${l}" height="12" rx="3" fill="${C.patata}"/>`;
const cube = () => `<rect x="-21" y="-19" width="43" height="41" rx="7" fill="${C.patataOsc}"/><rect x="-21" y="-19" width="40" height="35" rx="7" fill="${C.patata}"/>`;
const croqueta = () => `<ellipse rx="40" ry="24" cy="3" fill="${C.rebozadoOsc}"/><ellipse rx="40" ry="22" fill="${C.rebozado}"/>` + Array.from({ length: 11 }, () => circ(r(-27, 27), r(-12, 12), r(1.6, 3), r(0, 1) > 0.5 ? '#F3C877' : C.rebozadoOsc)).join('');
const egg = (s = 1) => at(0, 0, 0, blob(52, '#E8DFCC', 0.1) + at(-1, -3, 0, blob(50, C.clara, 0.12)) + circ(3, 0, 21, '#DE8F12') + circ(3, -2, 20, C.yema) + `<path d="M-8 -9q6 -8 15 -7" stroke="#FCD98A" stroke-width="5" fill="none" stroke-linecap="round"/>`, s);
const lemon = (s = 1) => at(0, 0, 0, circ(0, 0, 30, C.limon) + circ(0, 0, 25, '#FFF9DC') + Array.from({ length: 8 }, (_, i) => `<path d="M0 0L-7 -21Q0 -25 7 -21Z" fill="${C.limon}" transform="rotate(${i * 45})"/>`).join(''), s);
const tomato = (s = 1) => at(0, 0, 0, circ(0, 0, 32, C.tomate) + circ(0, 0, 27, C.tomateClaro) + [0, 120, 240].map((a) => `<path d="M-13 -9Q0 -26 13 -9Q0 -3 -13 -9Z" fill="${C.tomate}" transform="rotate(${a})"/>` + at(0, 0, a, circ(-5, -13, 2.2, '#F8D98B') + circ(5, -13, 2.2, '#F8D98B'))).join(''), s);
const leaf = (fill: string = C.hoja) => `<path d="M0 -46Q30 -34 25 -6Q34 14 8 40Q0 46 -8 40Q-34 14 -25 -6Q-30 -34 0 -46Z" fill="${fill}"/><path d="M0 -34V36M0 -12L13 -22M0 -12L-13 -22M0 10L14 0M0 10L-14 0" stroke="#fff" stroke-opacity=".45" stroke-width="3" fill="none" stroke-linecap="round"/>`;
const prawn = () => `<path d="M-38 24Q-46 -30 4 -36Q44 -36 44 2Q42 22 24 20Q24 -6 2 -6Q-14 -4 -14 26Z" fill="${C.gamba}"/><path d="M-36 2L-15 8M-24 -20L-8 -2M2 -36L4 -7M28 -28L16 -4" stroke="${C.gambaOsc}" stroke-width="4" stroke-linecap="round"/><path d="M-38 24L-52 44L-27 38L-10 48L-14 26Z" fill="${C.gambaOsc}"/>` + circ(30, -4, 3.4, C.negro) + `<path d="M36 14q16 10 12 30M28 18q4 14 -4 26" stroke="${C.gambaOsc}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
const sausage = () => circ(1, 2, 17, '#8E2F20') + circ(0, 0, 16, '#C65440') + `<path d="M-8 -5q8 -8 15 -2" stroke="#E58B72" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
const parsley = () => Array.from({ length: 3 }, (_, i) => at(0, 0, i * 120, `<ellipse cy="-6" rx="3.6" ry="6" fill="${C.hoja}"/>`)).join('');
const jamon = (s = 1) => at(0, 0, 0, `<path d="M-50 -18Q-20 -36 10 -24T54 -10Q46 22 12 20T-46 22Q-58 2 -50 -18Z" fill="${C.jamon}"/><path d="M-44 -10Q-14 -24 12 -12T48 -4M-42 10Q-10 -2 14 8T42 10" stroke="${C.jamonClaro}" stroke-width="5" fill="none" stroke-linecap="round"/>`, s);
const drizzle = (color: string, w = 9, d = 'M-70 -30q24 -26 44 0t44 0 44 0M-60 20q24 -26 44 0t44 0 40 0') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
const bowl = (fill: string, rad = 36) => circ(0, 3, rad, C.borde) + circ(0, 0, rad, C.loza) + circ(0, 0, rad - 7, fill) + `<path d="M${-rad / 2} ${-rad / 5}q${rad / 3} ${-rad / 3} ${rad * 0.8} 0" stroke="#fff" stroke-opacity=".5" stroke-width="4" fill="none" stroke-linecap="round"/>`;

const scatter = (count: number, rad: number, draw: () => string) =>
  Array.from({ length: count }, (_, i) => {
    const a = i * 2.39996 + r(-0.2, 0.2);
    const d = rad * Math.sqrt((i + 0.4) / count);
    return at(200 + Math.cos(a) * d, 200 + Math.sin(a) * d, r(0, 360), draw());
  }).join('');

const fries = (count: number, rad: number) => scatter(count, rad, () => fry(r(56, 86)));

const toast = () => `<path d="M-62 -84Q-84 -70 -76 -20V74Q-76 88 -60 88H60Q76 88 76 74V-20Q84 -70 62 -84Q0 -108 -62 -84Z" fill="${C.panOsc}"/><path d="M-60 -88Q-80 -74 -72 -24V68Q-72 80 -58 80H58Q72 80 72 68V-24Q80 -74 60 -88Q0 -110 -60 -88Z" fill="${C.miga}" stroke="${C.pan}" stroke-width="8"/>`;
const baguette = (fill: string) =>
  `<path d="M-150 14Q-160 -40 -118 -44H118Q160 -40 150 14Q146 42 110 42H-110Q-146 42 -150 14Z" fill="${C.panOsc}"/>${fill}` +
  `<path d="M-148 -12Q-154 -58 -112 -60H112Q154 -58 148 -12Q140 6 110 4H-110Q-140 6 -148 -12Z" fill="${C.pan}"/>` +
  [-96, -48, 0, 48, 96].map((x) => `<path d="M${x - 14} -8q4 -26 30 -40" stroke="${C.miga}" stroke-width="9" fill="none" stroke-linecap="round"/>`).join('');
const sandwich = () => `<path d="M-70 52L0 -66L70 52Z" fill="${C.panOsc}" stroke="${C.panOsc}" stroke-width="16" stroke-linejoin="round"/><path d="M-70 40L0 -78L70 40Z" fill="${C.miga}" stroke="${C.pan}" stroke-width="12" stroke-linejoin="round"/>`;

// ---- Los platos ----
const make: Record<string, () => string> = {
  combos: () => plate(
    [-90, 30, 150].map((a, i) => {
      const x = 200 + Math.cos((a * Math.PI) / 180) * 66, y = 200 + Math.sin((a * Math.PI) / 180) * 66;
      if (i === 0) return at(x, y, 0, [[-34, 4], [32, -4], [0, 22]].map(([u, v]) => at(u!, v!, 0, ring(0.85))).join(''));
      if (i === 1) return at(x, y, 0, [[-8, -26, 20], [18, 4, 60], [-20, 24, -10]].map(([u, v, w]) => at(u!, v!, w!, croqueta())).join(''));
      return at(x, y, 0, [[-26, -14, 10], [12, -26, 40], [-14, 24, 70], [22, 12, 15]].map(([u, v, w]) => at(u!, v!, w!, cube())).join('') + at(0, 0, 0, drizzle(C.tomate, 9, 'M-36 -14q14 -18 28 0t28 0M-26 18q14 -16 26 0t24 -4')));
    }).join('') + at(200, 196, 0, bowl(C.alioli, 30)), C.tomate),
  'productos-del-mar': () => plate(
    [[150, 142], [214, 124], [130, 206], [186, 190]].map(([x, y]) => at(x!, y!, 0, ring(1.05))).join('') +
    at(256, 184, 20, prawn()) + at(190, 268, -35, prawn()) + at(266, 262, 0, lemon(1.05)), '#2F5D7C'),
  ensaladas: () => plate(
    Array.from({ length: 13 }, (_, i) => { const a = (i / 13) * 6.283; return at(200 + Math.cos(a) * 74, 200 + Math.sin(a) * 74, (a * 180) / Math.PI + 90, leaf(i % 2 ? C.hoja : C.hojaClara), 1.05); }).join('') +
    Array.from({ length: 6 }, (_, i) => at(200 + Math.cos(i) * 28, 200 + Math.sin(i) * 28, i * 60, leaf(i % 2 ? C.hojaClara : C.hoja), 0.9)).join('') +
    at(148, 168, 0, tomato(1)) + at(250, 160, 40, tomato(0.95)) + at(214, 256, 80, tomato(1)) +
    at(196, 200, 0, circ(0, 0, 30, C.clara) + circ(0, 0, 17, C.yema)) +
    [[258, 220], [142, 234], [200, 136]].map(([x, y]) => at(x!, y!, r(0, 90), `<circle r="20" fill="none" stroke="${C.cebolla}" stroke-width="5"/><circle r="11" fill="none" stroke="${C.cebolla}" stroke-width="4"/>`)).join('')),
  'huevos-rotos': () => plate(fries(40, 100) + at(166, 176, 10, egg(1.12)) + at(240, 222, 70, egg(1.08)) + at(238, 142, 24, jamon(0.7)) + at(150, 256, -20, jamon(0.7)) + scatter(7, 100, parsley), C.tomate, 1),
  salchipapas: () => plate(fries(42, 104) + scatter(13, 86, sausage) + at(200, 196, -12, drizzle(C.tomate, 9)) + at(204, 214, -12, drizzle(C.queso, 8)), C.yema, 1),
  raciones: () => plate([[150, 146, 30], [226, 138, -20], [134, 210, 80], [270, 196, 70], [186, 266, 10], [252, 258, -40]].map(([x, y, a]) => at(x!, y!, a!, croqueta(), 1.12)).join('') + at(200, 202, 0, bowl(C.alioli, 38))),
  bocadillos: () => board(at(196, 196, -8,
    baguette([-116, -70, -24, 22, 68, 112].map((x, i) => at(x, 26, 0, `<path d="M-30 0Q-28 24 0 20T32 4Z" fill="${i % 2 ? C.hojaClara : C.hoja}"/>`)).join('') +
      [-92, -30, 34, 94].map((x) => at(x, 16, 0, `<ellipse rx="40" ry="18" fill="${C.jamon}"/><path d="M-26 6q26 10 52 0" stroke="${C.jamonClaro}" stroke-width="5" fill="none"/>`)).join('')), 1.05)),
  tostajos: () => board(at(122, 194, -5, toast() + at(0, -14, 0, tomato(1.05)) + at(-28, 34, 20, tomato(0.8)) + at(6, -40, 8, jamon(1.02)) + at(4, 30, -12, jamon(1.05)), 0.98) +
    at(272, 194, 6, toast() + at(0, -42, 0, `<path d="M-52 -14Q0 -34 52 -12Q60 14 0 16T-52 -14Z" fill="#EE9470"/><path d="M-38 -10Q0 -22 40 -6M-30 4Q4 -6 34 6" stroke="#FAD0BB" stroke-width="5" fill="none"/>`) + at(0, 22, 0, `<path d="M-52 -14Q0 -34 52 -12Q60 14 0 16T-52 -14Z" fill="#EE9470"/><path d="M-38 -10Q0 -22 40 -6M-30 4Q4 -6 34 6" stroke="#FAD0BB" stroke-width="5" fill="none"/>`) + at(-4, -10, 0, circ(-24, 0, 11, C.clara) + circ(20, -6, 13, C.clara) + circ(4, 58, 13, C.clara)) + at(10, 12, 30, parsley(), 1.6), 0.94)),
  hamburguesas: () => plate(at(148, 262, 0, Array.from({ length: 12 }, () => at(r(-40, 60), r(-12, 34), r(-30, 30), fry(74))).join('')) +
    at(214, 176, 0, Array.from({ length: 10 }, (_, i) => at(Math.cos(i * 0.628) * 72, Math.sin(i * 0.628) * 72, i * 36 + 90, leaf(i % 2 ? C.hoja : C.hojaClara), 0.6)).join('') +
      `<rect x="-66" y="-66" width="132" height="132" rx="8" fill="${C.queso}" transform="rotate(20)"/>` + circ(0, 4, 77, C.carne) + circ(0, 3, 74, C.panOsc) + circ(0, -2, 73, C.pan) + `<path d="M-46 -30Q-24 -60 14 -58" stroke="#EDBB78" stroke-width="10" fill="none" stroke-linecap="round"/>` +
      Array.from({ length: 22 }, (_, i) => { const a = i * 2.4, d = 58 * Math.sqrt((i + 1) / 22); return at(Math.cos(a) * d, Math.sin(a) * d, r(0, 180), `<ellipse rx="5" ry="3" fill="${C.miga}"/>`); }).join(''))),
  sandwiches: () => plate(
    at(200, 200, 0, [[-52, -30, -30], [54, -22, 34], [0, 62, 180]].map(([x, y, a], i) => at(x!, y!, a!, sandwich() + at(0, 0, 0, i === 0 ? `<path d="M-62 46H62" stroke="${C.hoja}" stroke-width="9"/>` : i === 1 ? `<path d="M-62 46H62" stroke="${C.tomate}" stroke-width="9"/>` : `<path d="M-62 46H62" stroke="${C.queso}" stroke-width="9"/>`) + circ(0, 2, 8, C.hoja) + circ(0, 2, 3, C.tomate), 0.92)).join('')), C.yema),
  encargos: () => `<rect x="2" y="172" width="396" height="56" rx="28" fill="none" stroke="${C.hierro}" stroke-width="14"/>` + circ(200, 200, 172, C.hierro) + circ(200, 200, 160, '#4A4843') + circ(200, 200, 150, C.arroz) +
    scatter(110, 142, () => `<ellipse rx="6" ry="2.6" fill="${rnd() > 0.5 ? '#F8D06A' : '#D99A1E'}"/>`) +
    [[128, 150, -20], [272, 146, 60], [200, 284, 190]].map(([x, y, a]) => at(x!, y!, a!, prawn(), 1.05)).join('') +
    [[200, 118], [120, 226], [282, 232]].map(([x, y]) => at(x!, y!, r(0, 360), `<path d="M0 34Q-30 6 -16 -20Q0 -36 16 -20Q30 6 0 34Z" fill="${C.negro}"/><path d="M0 26Q-18 4 -9 -14Q0 -24 9 -14Q18 4 0 26Z" fill="#F0963C"/>`)).join('') +
    [[160, 196, 30], [240, 196, -30], [200, 236, 90], [150, 280, 60], [250, 290, -50]].map(([x, y, a]) => at(x!, y!, a!, `<rect x="-26" y="-5" width="52" height="10" rx="5" fill="${C.tomate}"/>`)).join('') +
    scatter(16, 130, () => circ(0, 0, 6, C.hoja)) + at(200, 190, 0, lemon(1)),
  postre: () => plate(circ(200, 206, 92, '#8A4A17') + circ(200, 200, 74, '#D98C2B') + circ(200, 198, 66, '#F0C15A') + circ(200, 196, 48, '#A65B1C') + `<path d="M172 180Q188 160 214 164" stroke="#E3A04F" stroke-width="8" fill="none" stroke-linecap="round"/>` +
    [[286, 226], [268, 254], [294, 258]].map(([x, y]) => at(x!, y!, 0, blob(22, '#FFFFFF', 0.1) + `<path d="M-10 -2q10 -12 18 0" stroke="${C.borde}" stroke-width="4" fill="none" stroke-linecap="round"/>`)).join(''), C.tomate),
};

const bodies: Record<string, string> = {};
Object.entries(make).forEach(([slug, draw], i) => {
  seed = 1000 + i * 77;
  bodies[slug] = draw();
  writeFileSync(`${OUT}/${slug}.svg`, svg(bodies[slug]!));
});

// Imagen para compartir (1200×630)
const put = (slug: string, x: number, y: number, s: number, rot = 0) => `<g transform="translate(${x} ${y}) scale(${s}) rotate(${rot} 200 200)">${bodies[slug]}</g>`;
const og = svg(`<rect width="1200" height="630" fill="${C.oliva}"/>` + put('productos-del-mar', 700, -90, 1) + put('huevos-rotos', 960, 180, 0.95) + put('raciones', 640, 330, 0.92) +
  `<text x="70" y="300" font-family="DejaVu Serif" font-weight="700" font-size="112" fill="#FAF8F2">Barracu</text><text x="74" y="366" font-family="DejaVu Sans" font-size="32" fill="#FAF8F2">Cocina casera en Fuenlabrada</text>`, 1200, 630);
await sharp(Buffer.from(og)).png({ palette: true }).toFile('src/assets/img/og.png');

if (process.argv[2]) {
  const names = Object.keys(bodies);
  await sharp(Buffer.from(svg(`<rect width="1640" height="1240" fill="#FAF8F2"/>` + names.map((s, i) => put(s, 10 + (i % 4) * 410, 10 + Math.floor(i / 4) * 410, 1)).join(''), 1640, 1240))).png().toFile(process.argv[2]);
}
console.log(`✓ ${Object.keys(bodies).length} platos dibujados`);
