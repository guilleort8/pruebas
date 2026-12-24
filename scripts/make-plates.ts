/**
 * Dibuja los platos ilustrados de la web (vistos desde arriba) en src/assets/platos/
 * y la imagen para compartir en redes. Uso: npm run platos
 * Son ilustraciones propias, no fotos: cuando haya fotos reales, se añaden en src/data/images.ts.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { create } from 'fontkitten';
import sharp from 'sharp';
import { categories, slugify } from '../src/data/menu';

const OUT = 'src/assets/platos';
mkdirSync(`${OUT}/carta`, { recursive: true });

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

// ---- Un dibujo por cada plato de la carta (baraja y platos de la casa) ----
type P = [x: number, y: number, rot?: number, s?: number];
const put_ = (spots: P[], draw: () => string) => spots.map(([x, y, a = 0, k = 1]) => at(x, y, a, draw(), k)).join('');
const crumbs = (w: number, h: number, count = 9) => Array.from({ length: count }, () => circ(r(-w, w), r(-h, h), r(1.6, 3), rnd() > 0.5 ? '#F3C877' : C.rebozadoOsc)).join('');
const grill = (w: number, color = '#7A4A2B') => [-0.5, 0, 0.5].map((k) => `<path d="M${n(k * w - 8)} -15l16 30" stroke="${color}" stroke-width="5" stroke-linecap="round" opacity=".7"/>`).join('');
const lacon = () => `<ellipse rx="38" ry="26" cy="3" fill="#C97F77"/><ellipse rx="38" ry="25" fill="#EDB3A8"/><path d="M-26 -8Q-4 -20 20 -10M-24 8Q0 0 26 6" stroke="#FBE3DC" stroke-width="5" fill="none" stroke-linecap="round"/>` + Array.from({ length: 9 }, () => circ(r(-25, 25), r(-14, 14), r(1.5, 2.8), C.tomate)).join('');
const oreja = () => at(0, 0, 0, `<g transform="translate(0 4)">${blob(27, '#7E4526', 0.25, 7)}</g>` + blob(26, '#B9703F', 0.25, 7) + `<path d="M-12 -6Q0 -16 12 -6M-10 7Q2 0 12 8" stroke="#E7B48A" stroke-width="4.5" fill="none" stroke-linecap="round"/>`);
const chopito = () => `<path d="M-6 16q-6 16 -14 20M0 18q0 16 -2 24M7 16q6 14 14 18" stroke="${C.rebozadoOsc}" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M0 -42Q26 -20 20 12Q0 26 -20 12Q-26 -20 0 -42Z" fill="${C.rebozadoOsc}"/><path d="M0 -42Q23 -20 17 9Q0 21 -17 9Q-23 -20 0 -42Z" fill="${C.rebozado}"/><path d="M-6 -24q-6 10 -5 22" stroke="#F3C877" stroke-width="4" fill="none" stroke-linecap="round"/>`;
const sepia = () => `<path d="M0 -78Q58 -58 54 14Q40 66 0 66T-54 14Q-58 -58 0 -78Z" fill="#DCC7A6"/><path d="M0 -78Q54 -58 50 10Q38 58 0 58T-50 10Q-54 -58 0 -78Z" fill="#FBF1DE"/>` + [-40, -14, 12, 38].map((y) => `<path d="M-30 ${y + 10}L30 ${y - 10}" stroke="#A9713B" stroke-width="7" stroke-linecap="round"/>`).join('');
const pez = (body: string, light: string, dark: string) => `<path d="M-58 0Q-20 -26 34 -8L58 -20L54 2L60 20L34 10Q-20 26 -58 0Z" fill="${dark}"/><path d="M-58 -2Q-20 -26 34 -9L56 -19L52 0L56 14L34 7Q-20 20 -58 -2Z" fill="${body}"/><path d="M-36 -6Q-8 -14 24 -5" stroke="${light}" stroke-width="5" fill="none" stroke-linecap="round"/>` + circ(-42, -4, 3, C.negro);
const filete = () => `<path d="M-60 0Q-20 -22 58 -4Q20 20 -60 0Z" fill="#B9C2C4"/><path d="M-60 -2Q-20 -22 58 -5Q20 12 -60 -2Z" fill="#F4F3EC"/><path d="M-40 -3Q0 -12 40 -4" stroke="#8FA0A6" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
const dado = () => blob(25, C.rebozadoOsc, 0.16, 8) + at(0, -3, 0, blob(24, C.rebozado, 0.16, 8) + crumbs(14, 12));
const chorizo = () => circ(1, 3, 25, '#7E2415') + circ(0, 0, 24, '#B8371F') + [[-9, -8], [8, -10], [10, 6], [-5, 9], [0, -1]].map(([x, y]) => circ(x!, y!, 3.4, '#EFA58D')).join('');
const morcilla = () => circ(1, 3, 28, '#1E1512') + circ(0, 0, 27, '#43281F') + Array.from({ length: 13 }, () => at(r(-17, 17), r(-17, 17), r(0, 180), `<ellipse rx="4.4" ry="2.4" fill="#F1E3CB"/>`)).join('');
const tiraPimiento = (color: string = C.tomate) => `<path d="M-34 6Q-12 -16 10 -4T36 -8" stroke="${color}" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M-28 2Q-10 -12 8 -4" stroke="#fff" stroke-opacity=".35" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
const finger = () => `<rect x="-52" y="-15" width="104" height="36" rx="17" fill="${C.rebozadoOsc}"/><rect x="-52" y="-18" width="104" height="34" rx="17" fill="${C.rebozado}"/>` + crumbs(42, 11, 16);
const cuna = () => `<path d="M-46 18L38 -26Q48 0 40 28Z" fill="#8A5A2B"/><path d="M-46 14L34 -26Q42 0 36 23Z" fill="#F7E2A0"/>` + circ(8, 4, 3, '#E2BF63') + circ(22, -6, 4, '#E2BF63') + circ(20, 13, 2.6, '#E2BF63');
const cachopo = () => `<path d="M-116 6Q-110 -52 -20 -54T112 -20Q122 40 40 54T-80 50Q-114 42 -116 6Z" fill="${C.rebozadoOsc}"/><path d="M-116 0Q-110 -58 -20 -60T112 -26Q122 32 40 46T-80 42Q-114 34 -116 0Z" fill="${C.rebozado}"/>` + crumbs(86, 36, 46) + [-56, -6, 46].map((x) => `<path d="M${x} -50q-12 46 2 94" stroke="#FFFDF7" stroke-width="13" fill="none"/><path d="M${x} -48q-12 44 2 90" stroke="${C.queso}" stroke-width="6" fill="none"/><path d="M${x + 5} -47q-12 44 2 88" stroke="${C.jamon}" stroke-width="4" fill="none"/>`).join('');
const beicon = () => `<path d="M-60 -10Q-40 -26 -20 -10T20 -10T60 -10V10Q40 -6 20 10T-20 10T-60 10Z" fill="#A93A2A"/><path d="M-58 -2Q-40 -17 -20 -2T20 -2T58 -2" stroke="#F3C9B4" stroke-width="6" fill="none"/>`;
const lomo = () => `<ellipse rx="46" ry="29" cy="4" fill="#A8693C"/><ellipse rx="46" ry="28" fill="#E3B183"/>` + grill(44);
const aro = () => `<circle r="19" fill="none" stroke="${C.cebolla}" stroke-width="5"/><circle r="10" fill="none" stroke="${C.cebolla}" stroke-width="4"/>`;
const esparrago = () => `<rect x="-44" y="-7" width="76" height="14" rx="7" fill="#F2EBC6"/><path d="M26 -9Q48 -8 54 0Q48 8 26 9Z" fill="#B9C27A"/><path d="M-26 -7l8 6M-4 -7l8 6" stroke="#D3CB97" stroke-width="3"/>`;
const atun = () => blob(20, '#B98568', 0.22, 7) + `<path d="M-10 -5q10 -6 20 0M-9 4q9 -5 18 0" stroke="#E2BDA4" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
const cabra = () => circ(0, 3, 25, '#CDBB95') + circ(0, 0, 24, '#FFFFFF') + circ(0, 0, 17, '#F6EFD9');
const nuez = () => blob(11, '#9A6437', 0.2, 7) + `<path d="M-5 0h10M0 -5v10" stroke="#D9A873" stroke-width="2.5"/>`;
const salmon = () => `<path d="M-52 -14Q0 -34 52 -12Q60 14 0 16T-52 -14Z" fill="#EE9470"/><path d="M-38 -10Q0 -22 40 -6M-30 4Q4 -6 34 6" stroke="#FAD0BB" stroke-width="5" fill="none"/>`;
const huevoCocido = () => circ(0, 0, 25, '#E8DFCC') + circ(0, -1, 24, C.clara) + circ(0, -1, 13, C.yema);
const lechugas = (count = 13, rad = 74) => Array.from({ length: count }, (_, i) => { const a = (i / count) * 6.283; return at(200 + Math.cos(a) * rad, 200 + Math.sin(a) * rad, (a * 180) / Math.PI + 90, leaf(i % 2 ? C.hoja : C.hojaClara), 1.05); }).join('') + Array.from({ length: 6 }, (_, i) => at(200 + Math.cos(i) * 28, 200 + Math.sin(i) * 28, i * 60, leaf(i % 2 ? C.hojaClara : C.hoja), 0.9)).join('');
const tortilla = (rad: number) => circ(0, 5, rad, '#B9791F') + circ(0, 0, rad, '#EDB43E') + Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, d = rad * 0.82 * Math.sqrt((i + 0.5) / 16); return at(Math.cos(a) * d, Math.sin(a) * d, r(0, 180), `<ellipse rx="${n(rad * 0.15)}" ry="${n(rad * 0.09)}" fill="${i % 3 ? '#F6CE6B' : '#C98A2C'}"/>`); }).join('');
const corner = (body: string, x = 262, y = 262, k = 1) => at(x, y, 0, body, k);

/** Bocadillo: el relleno asoma entre los dos panes. */
const bocata = (fill: () => string, spots: number[] = [-98, -34, 32, 96], y = 24, under = '') =>
  board(at(196, 196, -8, baguette(under + spots.map((x, i) => at(x, y + (i % 2 ? 4 : 0), i % 2 ? 6 : -6, fill())).join('')), 1.05));
const verdes = (y = 30) => [-116, -70, -24, 22, 68, 112].map((x, i) => at(x, y, 0, `<path d="M-30 0Q-28 24 0 20T32 4Z" fill="${i % 2 ? C.hojaClara : C.hoja}"/>`)).join('');
const rojos = (y = 26) => [-104, -52, 0, 52, 104].map((x) => at(x, y, 0, `<ellipse rx="24" ry="11" fill="${C.tomate}"/>`)).join('');
/** Tostajo: dos rebanadas con lo mismo encima. */
const tostajo = (top: () => string) => board(at(122, 194, -5, toast() + top(), 0.98) + at(276, 194, 6, toast() + top(), 0.94));
/** Hamburguesa con patatas: lo que asoma por debajo del pan la distingue. */
const burger = (under: string, size = 1, bun = '') => plate(at(148, 262, 0, Array.from({ length: 12 }, () => at(r(-40, 60), r(-12, 34), r(-30, 30), fry(74))).join('')) +
  at(214, 176, 0, under + circ(0, 4, 76, bun || C.carne) + circ(0, 3, 73, C.panOsc) + circ(0, -2, 72, C.pan) + `<path d="M-46 -30Q-24 -60 14 -58" stroke="#EDBB78" stroke-width="10" fill="none" stroke-linecap="round"/>` +
    Array.from({ length: 22 }, (_, i) => { const a = i * 2.4, d = 56 * Math.sqrt((i + 1) / 22); return at(Math.cos(a) * d, Math.sin(a) * d, r(0, 180), `<ellipse rx="5" ry="3" fill="${C.miga}"/>`); }).join(''), size));
const around = (count: number, rad: number, draw: (i: number) => string, k = 1, from = 0) => Array.from({ length: count }, (_, i) => { const a = from + (i / count) * 6.283; return at(Math.cos(a) * rad, Math.sin(a) * rad, (a * 180) / Math.PI + 90, draw(i), k); }).join('');
const hojas = (rad = 74) => around(10, rad, (i) => leaf(i % 2 ? C.hoja : C.hojaClara), 0.6);
const lonchaQueso = (rot = 20) => `<rect x="-66" y="-66" width="132" height="132" rx="8" fill="${C.queso}" transform="rotate(${rot})"/>`;
const sandwichDe = (count: number, colors: string[], extra = '') => plate(Array.from({ length: count }, (_, i) => {
  const [x, y, a] = (count === 2 ? [[-52, -6, -14], [54, 10, 166]] : [[-52, -30, -30], [54, -22, 34], [0, 62, 180]])[i]!;
  return at(200 + x!, 200 + y!, a!, sandwich() + colors.map((c, k) => `<path d="M-66 ${48 - k * 9}H66" stroke="${c}" stroke-width="8" stroke-linecap="round"/>`).join('') + circ(0, -8, 8, C.hoja) + circ(0, -8, 3, C.tomate), count === 2 ? 1.12 : 0.92);
}).join('') + extra, C.yema);

const dishArt: Record<string, () => string> = {
  // Combos
  'combos/lacon-bravas-y-oreja-a-la-plancha': () => plate(put_([[142, 148, 10], [192, 128, -10], [168, 178, 24]], lacon) + put_([[236, 166, 20], [276, 172, 60], [252, 206, 5], [284, 214, 40]], cube) + at(258, 186, 0, drizzle(C.tomate, 9, 'M-36 -14q14 -18 28 0t28 0M-26 18q14 -16 26 0t24 -4')) + put_([[138, 236, 0], [182, 226, 50], [160, 272, 110], [206, 266, 200], [226, 236, 30]], oreja), C.tomate),
  'combos/calamares-alioli-y-croquetas': () => plate(put_([[140, 140], [196, 126], [156, 192]], ring) + put_([[256, 164, 60], [268, 214, 80], [224, 262, 10], [156, 266, -20]], croqueta) + corner(bowl(C.alioli, 34), 206, 206), C.tomate),
  'combos/chopitos-alioli-y-cazon': () => plate(put_([[136, 152, -30], [184, 126, 10], [130, 214, -60]], chopito) + put_([[252, 146], [280, 192], [262, 238], [214, 270], [160, 264]], dado) + corner(bowl(C.alioli, 34), 204, 200), C.tomate),
  // Productos del mar
  'productos-del-mar/fritura-de-pescado': () => plate(put_([[136, 140], [128, 206]], ring) + put_([[206, 122, 12], [180, 190, -30]], chopito) + put_([[262, 158, 20, 0.9], [256, 196, -10, 0.9]], () => pez(C.rebozado, '#F3C877', C.rebozadoOsc)) + put_([[150, 262], [196, 252]], dado) + at(250, 250, -20, prawn()) + corner(lemon(0.8), 218, 160), '#2F5D7C'),
  'productos-del-mar/chopitos': () => plate(put_([[140, 144, -30], [198, 122, 8], [256, 150, 40], [132, 214, -80], [270, 220, 110], [190, 196, 20], [160, 272, 200], [226, 268, 160]], chopito) + corner(lemon(0.9), 232, 206), '#2F5D7C'),
  'productos-del-mar/sepia-a-la-plancha': () => plate(at(180, 190, -24, sepia(), 1.18) + corner(lemon(0.95), 270, 256) + scatter(8, 80, parsley), '#2F5D7C'),
  'productos-del-mar/rabas-de-calamar': () => plate(put_([[132, 150, 20], [200, 124, -8], [264, 160, 40], [124, 212, 70], [160, 258, -20], [236, 266, 10], [280, 222, 80]], () => `<g transform="scale(.82)">${finger()}</g>`) + corner(bowl(C.alioli, 40), 202, 198), '#2F5D7C'),
  'productos-del-mar/boquerones-fritos': () => plate([-64, -32, 0, 32, 64].map((y, i) => at(196 + (i % 2) * 14, 194 + y, -14, pez(C.rebozado, '#F3C877', C.rebozadoOsc), 1.2)).join('') + corner(lemon(0.85), 278, 264), '#2F5D7C'),
  'productos-del-mar/boquerones-en-vinagre': () => plate(circ(200, 202, 104, '#F0E7B8') + [-66, -34, -2, 30, 62].map((y, i) => at(200 + (i % 2) * 10, 200 + y, -10, filete(), 1.3)).join('') + scatter(20, 92, () => `<rect x="-4" y="-3" width="8" height="6" rx="2" fill="${rnd() > 0.5 ? C.hoja : '#FFFDF7'}"/>`), '#2F5D7C'),
  'productos-del-mar/calamares': () => plate(put_([[138, 142], [204, 122], [264, 156], [126, 208], [186, 186], [250, 222], [164, 262], [222, 276]], () => ring(1.02)) + corner(lemon(0.9), 288, 268, 0.9), '#2F5D7C'),
  'productos-del-mar/gambon-a-la-plancha': () => plate(put_([[142, 146, 0, 1.15], [250, 140, 40, 1.15], [138, 244, -40, 1.15], [250, 244, 10, 1.15]], prawn) + corner(lemon(0.95), 198, 196) + scatter(7, 100, parsley), '#2F5D7C'),
  'productos-del-mar/cazon-adobado': () => plate(put_([[146, 142, 0, 1.15], [204, 124, 30, 1.15], [260, 156, 70, 1.15], [130, 204, 100, 1.15], [190, 188, 10, 1.15], [250, 216, 50, 1.15], [158, 262, 20, 1.15], [218, 270, 80, 1.15]], dado) + corner(lemon(0.8), 284, 268), '#2F5D7C'),
  // Ensaladas
  'ensaladas/ensalada-barracu': () => plate(lechugas() + at(140, 164, 0, tomato(0.85)) + at(258, 236, 30, tomato(0.85)) + put_([[206, 142], [256, 168], [150, 226], [206, 258]], cabra) + put_([[196, 196, 20, 0.62], [268, 206, 80, 0.5]], jamon) + scatter(9, 92, nuez) + `<path d="M126 196q26 -22 50 0t50 0 50 0" fill="none" stroke="#4A2118" stroke-width="6" stroke-linecap="round"/>`),
  'ensaladas/ensalada-mixta': () => plate(lechugas() + at(146, 160, 0, tomato(1)) + at(252, 156, 40, tomato(0.95)) + put_([[206, 252, 10], [204, 232, 4]], esparrago) + put_([[142, 226], [264, 222]], huevoCocido) + put_([[196, 188], [222, 180], [206, 204]], atun) + put_([[200, 130], [262, 262]], aro)),
  'huevos-rotos/huevos-rotos': make['huevos-rotos']!,
  'salchipapas/salchipapas': make.salchipapas!,
  // Raciones
  'raciones/oreja-a-la-plancha': () => plate(scatter(17, 96, oreja) + scatter(8, 90, parsley), C.oliva),
  'raciones/cachopo-de-ternera-trinchado': () => plate(at(200, 176, -10, cachopo(), 0.98) + at(196, 270, 0, [-60, -30, 0, 30, 60].map((x) => at(x, r(-8, 10), r(-40, 40), fry(62))).join(''))),
  'raciones/patatas-bravioli': () => plate(scatter(20, 96, cube) + at(200, 176, 0, drizzle(C.tomate, 15)) + at(204, 214, 0, drizzle(C.alioli, 14))),
  'raciones/patatas-bravas': () => plate(scatter(20, 96, cube) + at(200, 176, 0, drizzle(C.tomate, 17)) + at(204, 218, 0, drizzle(C.tomate, 14)), C.tomate),
  'raciones/patatas-alioli': () => plate(scatter(20, 96, cube) + at(200, 176, 0, drizzle(C.alioli, 17)) + at(204, 218, 0, drizzle(C.alioli, 14)) + scatter(9, 90, parsley), C.yema),
  'raciones/chorizos-al-infierno': () => plate(circ(200, 202, 106, '#A8682F') + circ(200, 200, 98, '#D9803A') + scatter(12, 84, chorizo) + scatter(6, 70, parsley), C.tomate),
  'raciones/lacon-a-la-gallega': () => plate(put_([[140, 150], [200, 128], [262, 154], [128, 212], [270, 218], [160, 264], [230, 268]], () => circ(0, 3, 29, '#D9AE55') + circ(0, 0, 28, '#F6DD94')) + put_([[164, 172, 10], [226, 170, -20], [176, 222, 30], [232, 224, 0], [200, 196, 60]], lacon), C.oliva),
  'raciones/croquetas-de-jamon': make.raciones!,
  'raciones/morcilla-de-burgos': () => plate(put_([[148, 144], [212, 126], [266, 172], [130, 210], [256, 236], [186, 262]], morcilla) + put_([[196, 184, 10, 1.1], [200, 212, -14, 1.1], [172, 200, 60]], () => tiraPimiento()), C.oliva),
  'raciones/fingers-de-pollo': () => plate(put_([[158, 148, 70], [206, 138, 86], [254, 156, 104], [140, 236, 20], [150, 268, 6]], finger) + corner(bowl(C.alioli, 34), 232, 256) + corner(bowl(C.tomate, 26), 284, 222), C.yema),
  'raciones/nuggets-de-pollo': () => plate(put_([[142, 148], [200, 124], [260, 150], [126, 208], [274, 212], [160, 264], [232, 268]], () => `<g transform="scale(1.15 .95)">${dado()}</g>`) + corner(bowl('#C9652B', 38), 200, 198), C.yema),
  'raciones/revuelto-de-morcilla': () => plate(scatter(26, 90, () => blob(26, rnd() > 0.45 ? '#F6C84F' : '#FBE08E', 0.24, 7)) + scatter(12, 82, () => `<g transform="scale(.62)">${morcilla()}</g>`) + put_([[160, 170, 20], [240, 220, -30], [190, 250, 60]], () => tiraPimiento('#A6602C')), C.oliva),
  'raciones/queso-curado': () => board([[108, 140, 0], [208, 132, 8], [300, 146, -6], [112, 216, 6], [208, 210, -4], [296, 226, 4], [160, 276, 0], [252, 282, 6]].map(([x, y, a]) => at(x!, y!, a!, cuna(), 1.02)).join('')),
  // Bocadillos
  'bocadillos/bocadillo-de-pollo-crujiente': () => bocata(() => `<g transform="scale(.7)">${finger()}</g>`, undefined, 18, verdes(34) + rojos(30)),
  'bocadillos/bocadillo-barracu': () => bocata(() => `<g transform="scale(.8)">${lomo()}</g>`, [-88, 0, 88], 16, [-120, -40, 40, 118].map((x) => at(x, 26, 0, `<path d="M-38 -10H38L14 24Z" fill="${C.queso}"/>`)).join('') + [-60, 58].map((x) => at(x, 30, 0, `<ellipse rx="34" ry="17" fill="#fff"/><ellipse rx="13" ry="9" cy="3" fill="${C.yema}"/>`)).join('') + [-104, 2, 104].map((x) => at(x, 34, 0, tiraPimiento('#4F7A3A'), 0.7)).join('')),
  'bocadillos/bocadillo-de-jamon-serrano': () => bocata(() => jamon(0.86), [-96, -30, 36, 100], 20, rojos(34)),
  'bocadillos/bocadillo-de-calamares': () => bocata(() => ring(0.82), [-112, -58, -4, 50, 106], 22),
  'bocadillos/bocadillo-de-lomo-a-la-plancha': () => bocata(lomo, [-90, -2, 88], 20),
  'bocadillos/bocadillo-de-panceta': () => bocata(() => `<rect x="-46" y="-16" width="92" height="36" rx="8" fill="#8E4A2A"/><rect x="-46" y="-18" width="92" height="33" rx="8" fill="#C77E55"/><path d="M-42 -7H42M-42 5H42" stroke="#F6DCC4" stroke-width="7" stroke-linecap="round"/>`, [-94, 0, 94], 20),
  'bocadillos/bocadillo-de-beicon': () => bocata(beicon, [-86, 6, 92], 20, [-40, 50].map((x) => at(x, 32, 0, beicon())).join('')),
  'bocadillos/bocadillo-de-chorizo-frito': () => bocata(chorizo, [-114, -68, -22, 24, 70, 114], 20),
  'bocadillos/bocadillo-de-salchichas-frescas': () => bocata(() => `<rect x="-58" y="-13" width="116" height="30" rx="15" fill="#8A4527"/><rect x="-58" y="-16" width="116" height="29" rx="14.5" fill="#C67A50"/><path d="M-44 -7H20" stroke="#EDB491" stroke-width="5" stroke-linecap="round"/>`, [-72, 62], 24),
  'bocadillos/bocadillo-de-morcilla-de-burgos': () => bocata(morcilla, [-108, -54, 0, 54, 108], 20),
  'bocadillos/bocadillo-de-tortilla-de-patatas': () => bocata(() => `<path d="M-62 -14H62V14Q62 28 48 28H-48Q-62 28 -62 14Z" fill="#B9791F"/><path d="M-62 -16H62V8Q62 22 48 22H-48Q-62 22 -62 8Z" fill="#F0BC49"/>` + [-40, -12, 18, 44].map((x, i) => `<ellipse cx="${x}" cy="${i % 2 ? 9 : 2}" rx="13" ry="6" fill="#F9DC8C"/>`).join(''), [-68, 64], 20),
  'bocadillos/bocadillo-de-tortilla-francesa': () => bocata(() => `<path d="M-66 -8Q-40 -20 0 -14T66 -10Q72 14 40 22T-50 22Q-74 14 -66 -8Z" fill="#F6CB55"/><path d="M-46 6Q0 -4 46 6" stroke="#FCE7A6" stroke-width="7" fill="none" stroke-linecap="round"/>`, [-66, 62], 20),
  'bocadillos/bocadillo-de-oreja': () => bocata(oreja, [-114, -70, -24, 22, 68, 112], 22),
  'bocadillos/bocadillo-de-lacon': () => bocata(lacon, [-98, -34, 32, 96], 20),
  // Tostajos
  'tostajos/tostajo-matrimonio': () => tostajo(() => at(-26, -50, 0, tomato(0.62)) + at(28, -48, 40, tomato(0.62)) + [[-22, 0], [-2, 1], [18, 0], [38, 1]].map(([y, k]) => at(0, y!, -6, k ? `<path d="M-52 0Q-16 -14 52 -2Q16 14 -52 0Z" fill="#7A4632"/><path d="M-34 -2Q0 -8 34 -1" stroke="#B98066" stroke-width="3" fill="none"/>` : filete(), k ? 1 : 0.92)).join('') + at(0, 66, 0, tomato(0.5))),
  'tostajos/tostajo-de-carne': () => tostajo(() => at(0, -42, 0, lomo(), 1.1) + at(2, 34, 0, lomo(), 1.1) + at(0, -2, 0, `<path d="M-52 -10H52L30 18L6 8L-20 22Z" fill="${C.queso}"/>`) + at(0, -44, 14, tiraPimiento()) + at(4, 44, -8, tiraPimiento('#4F7A3A'))),
  'tostajos/tostajo-ahumado': () => tostajo(() => blob(58, '#FFFDF7', 0.08) + at(0, -34, 0, salmon()) + at(0, 24, 8, salmon()) + put_([[-20, -4, 20, 1.5], [26, 52, 70, 1.5]], parsley)),
  'tostajos/tostajo-de-jamon': () => tostajo(() => at(-26, -52, 0, tomato(0.62)) + at(26, 58, 0, tomato(0.62)) + at(4, -34, 8, jamon(0.98)) + at(-2, 44, -12, jamon(0.98)) + at(0, 6, 0, egg(0.86))),
  'tostajos/tostajo-de-atun': () => tostajo(() => put_([[-30, -46], [4, -54], [34, -40], [-34, -8], [0, -14], [34, 0], [-28, 34], [8, 26], [34, 44], [-6, 60]], atun) + at(-4, -30, 18, tiraPimiento()) + at(4, 12, -12, tiraPimiento()) + at(-4, 48, 10, tiraPimiento())),
  // Hamburguesas
  'hamburguesas/hamburguesa-caramelizada': () => burger(hojas() + around(3, 72, () => cabra(), 1.05, 0.4) + around(6, 74, () => tiraPimiento('#A6602C'), 0.9, 1)),
  'hamburguesas/hamburguesa-barracu': () => burger(hojas(82) + at(-74, -52, 0, egg(0.9)) + around(4, 78, () => jamon(0.6), 1, 2.2) + lonchaQueso(20) + lonchaQueso(62), 1.04),
  'hamburguesas/hamburguesa-de-pollo-crujiente': () => burger(hojas() + around(4, 74, () => beicon(), 0.8, 0.3) + lonchaQueso(20) + blob(88, C.rebozadoOsc, 0.06, 12) + at(0, -2, 0, blob(86, C.rebozado, 0.06, 12)), 1, C.rebozadoOsc),
  'hamburguesas/hamburguesa-junior': () => burger(lonchaQueso(20), 0.84),
  // Sándwiches
  'sandwiches/sandwich-especial-barracu': () => sandwichDe(3, [C.hoja, C.tomate, C.queso, '#E39A88']),
  'sandwiches/sandwich-vegetal': () => sandwichDe(3, [C.hoja, C.tomate, '#FFFFFF']),
  'sandwiches/sandwich-mixto': () => sandwichDe(2, ['#E39A88', C.queso]),
  // Encargos
  'encargos/paella-mixta': make.encargos!,
  'encargos/tortilla-de-patatas': () => plate(at(200, 200, 0, tortilla(104)) + `<path d="M200 200L306 176A108 108 0 0 1 290 262Z" fill="${C.loza}"/>` + at(222, 210, 18, `<path d="M0 0L104 -24A108 108 0 0 1 92 56Z" fill="#B9791F"/><path d="M0 -4L104 -28A108 108 0 0 1 92 50Z" fill="#F0BC49"/><ellipse cx="66" cy="2" rx="14" ry="7" fill="#F9DC8C"/>`), C.yema),
};
categories.forEach((c, i) => c.dishes.forEach((d, j) => {
  const key = `${c.slug}/${slugify(d.name)}`;
  if (!dishArt[key]) throw new Error(`Falta el dibujo de ${key} en scripts/make-plates.ts`);
  seed = 5000 + i * 131 + j * 17;
  bodies[key] = dishArt[key]!();
  writeFileSync(`${OUT}/carta/${key.replace('/', '--')}.svg`, svg(bodies[key]!));
}));

// Letra de la web convertida en trazos, para que se vea igual en cualquier sitio
const font = (file: string) => create(readFileSync(`node_modules/@fontsource/${file}`));
const serif = font('dm-serif-display/files/dm-serif-display-latin-400-normal.woff') as any;
const sans = font('lato/files/lato-latin-700-normal.woff') as any;
const text = (f: any, str: string, x: number, y: number, size: number, fill: string) => {
  const k = size / f.unitsPerEm;
  const glyphs = [...str].map((ch) => f.glyphForCodePoint(ch.codePointAt(0)!));
  let pen = x / k - glyphs.reduce((w: number, g: any) => w + g.advanceWidth, 0) / 2;
  return `<g transform="translate(0 ${y}) scale(${k} ${-k})" fill="${fill}">${glyphs.map((g: any) => { const out = `<path transform="translate(${n(pen)} 0)" d="${g.path.toSVG()}"/>`; pen += g.advanceWidth; return out; }).join('')}</g>`;
};

// Icono de la pestaña del navegador
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#FAF8F2"/>${text(serif, 'B', 32, 48, 47, C.oliva)}</svg>`;
writeFileSync('public/favicon.svg', icon);
await sharp(Buffer.from(icon), { density: 288 }).resize(48, 48).png().toFile('public/favicon-48.png');
await sharp(Buffer.from(icon.replace(' rx="14"', '')), { density: 600 }).resize(180, 180).png().toFile('public/apple-touch-icon.png');

// Imagen para compartir (1200×630): mantel, platos a los lados y el nombre en el centro (aguanta un recorte cuadrado)
const put = (slug: string, x: number, y: number, s: number, rot = 0) => `<g transform="translate(${x} ${y}) scale(${s}) rotate(${rot} 200 200)">${bodies[slug]}</g>`;
const checks = Array.from({ length: 11 }, (_, i) => `<rect x="${i * 112}" width="56" height="630" fill="${C.oliva}" opacity=".42"/>`).join('') + Array.from({ length: 6 }, (_, i) => `<rect y="${i * 112}" width="1200" height="56" fill="${C.oliva}" opacity=".42"/>`).join('');
const og = svg(`<rect width="1200" height="630" fill="#FBFAF4"/>${checks}` + put('productos-del-mar', -90, -70, 1) + put('huevos-rotos', -40, 300, 0.95) + put('ensaladas', 900, -90, 0.95) + put('hamburguesas/hamburguesa-barracu', 850, 270, 1) +
  `<rect x="305" y="180" width="590" height="270" rx="22" fill="#FAF8F2" stroke="#1A1A1A" stroke-width="4"/>` + text(serif, 'Barracu', 600, 335, 150, C.oliva) + text(sans, 'Cocina casera en Fuenlabrada', 600, 402, 37, '#1A1A1A'), 1200, 630);
await sharp(Buffer.from(og)).png({ palette: true }).toFile('src/assets/img/og.png');

if (process.argv[2]) {
  const names = Object.keys(bodies), cols = 10, rows = Math.ceil(names.length / cols);
  await sharp(Buffer.from(svg(`<rect width="${cols * 410}" height="${rows * 410}" fill="#FAF8F2"/>` + names.map((k, i) => put(k, 5 + (i % cols) * 410, 5 + Math.floor(i / cols) * 410, 1)).join(''), cols * 410, rows * 410))).resize(1640).png().toFile(process.argv[2]);
}
console.log(`✓ ${Object.keys(bodies).length} platos dibujados`);
