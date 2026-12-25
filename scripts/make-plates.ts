/**
 * Dibuja los platos ilustrados de la web (vistos desde arriba) en src/assets/platos/
 * y la imagen para compartir en redes. Uso: npm run platos
 * Son ilustraciones propias, no fotos: cuando haya fotos reales, se añaden en src/data/images.ts.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { create } from 'fontkitten';
import sharp from 'sharp';
import { categories, slugify } from '../src/data/menu';
import { logo, logoB } from '../src/lib/logo';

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
const egg = (s = 1) => at(0, 0, 0, blob(52, '#E8DFCC', 0.1) + at(-1, -3, 0, blob(50, C.clara, 0.12)) + circ(3, 0, 21, '#DE8F12') + circ(3, -2, 20, C.yema) + `<path d="M-8 -9q6 -8 15 -7" stroke="#FCD98A" stroke-width="5" fill="none" stroke-linecap="round"/>`, s);
const lemon = (s = 1) => at(0, 0, 0, circ(0, 0, 30, C.limon) + circ(0, 0, 25, '#FFF9DC') + Array.from({ length: 8 }, (_, i) => `<path d="M0 0L-7 -21Q0 -25 7 -21Z" fill="${C.limon}" transform="rotate(${i * 45})"/>`).join(''), s);
const tomato = (s = 1) => at(0, 0, 0, circ(0, 0, 32, C.tomate) + circ(0, 0, 27, C.tomateClaro) + [0, 120, 240].map((a) => `<path d="M-13 -9Q0 -26 13 -9Q0 -3 -13 -9Z" fill="${C.tomate}" transform="rotate(${a})"/>` + at(0, 0, a, circ(-5, -13, 2.2, '#F8D98B') + circ(5, -13, 2.2, '#F8D98B'))).join(''), s);
const leaf = (fill: string = C.hoja) => `<path d="M0 -46Q30 -34 25 -6Q34 14 8 40Q0 46 -8 40Q-34 14 -25 -6Q-30 -34 0 -46Z" fill="${fill}"/><path d="M0 -34V36M0 -12L13 -22M0 -12L-13 -22M0 10L14 0M0 10L-14 0" stroke="#fff" stroke-opacity=".45" stroke-width="3" fill="none" stroke-linecap="round"/>`;
const prawn = () => `<path d="M-38 24Q-46 -30 4 -36Q44 -36 44 2Q42 22 24 20Q24 -6 2 -6Q-14 -4 -14 26Z" fill="${C.gamba}"/><path d="M-36 2L-15 8M-24 -20L-8 -2M2 -36L4 -7M28 -28L16 -4" stroke="${C.gambaOsc}" stroke-width="4" stroke-linecap="round"/><path d="M-38 24L-52 44L-27 38L-10 48L-14 26Z" fill="${C.gambaOsc}"/>` + circ(30, -4, 3.4, C.negro) + `<path d="M36 14q16 10 12 30M28 18q4 14 -4 26" stroke="${C.gambaOsc}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
const parsley = () => Array.from({ length: 3 }, (_, i) => at(0, 0, i * 120, `<ellipse cy="-6" rx="3.6" ry="6" fill="${C.hoja}"/>`)).join('');
const jamon = (s = 1) => at(0, 0, 0, `<path d="M-50 -18Q-20 -36 10 -24T54 -10Q46 22 12 20T-46 22Q-58 2 -50 -18Z" fill="${C.jamon}"/><path d="M-44 -10Q-14 -24 12 -12T48 -4M-42 10Q-10 -2 14 8T42 10" stroke="${C.jamonClaro}" stroke-width="5" fill="none" stroke-linecap="round"/>`, s);
const bowl = (fill: string, rad = 36) => circ(0, 3, rad, C.borde) + circ(0, 0, rad, C.loza) + circ(0, 0, rad - 7, fill) + `<path d="M${-rad / 2} ${-rad / 5}q${rad / 3} ${-rad / 3} ${rad * 0.8} 0" stroke="#fff" stroke-opacity=".5" stroke-width="4" fill="none" stroke-linecap="round"/>`;

const scatter = (count: number, rad: number, draw: () => string) =>
  Array.from({ length: count }, (_, i) => {
    const a = i * 2.39996 + r(-0.2, 0.2);
    const d = rad * Math.sqrt((i + 0.4) / count);
    return at(200 + Math.cos(a) * d, 200 + Math.sin(a) * d, r(0, 360), draw());
  }).join('');


const baguette = (fill: string) =>
  `<path d="M-150 14Q-160 -40 -118 -44H118Q160 -40 150 14Q146 42 110 42H-110Q-146 42 -150 14Z" fill="${C.panOsc}"/>${fill}` +
  `<path d="M-148 -12Q-154 -58 -112 -60H112Q154 -58 148 -12Q140 6 110 4H-110Q-140 6 -148 -12Z" fill="${C.pan}"/>` +
  [-96, -48, 0, 48, 96].map((x) => `<path d="M${x - 14} -8q4 -26 30 -40" stroke="${C.miga}" stroke-width="9" fill="none" stroke-linecap="round"/>`).join('');

// ---- Un dibujo por cada plato de la carta (baraja y platos de la casa) ----
type P = [x: number, y: number, rot?: number, s?: number];
const put_ = (spots: P[], draw: () => string) => spots.map(([x, y, a = 0, k = 1]) => at(x, y, a, draw(), k)).join('');
const crumbs = (w: number, h: number, count = 9) => Array.from({ length: count }, () => circ(r(-w, w), r(-h, h), r(1.6, 3), rnd() > 0.5 ? '#F3C877' : C.rebozadoOsc)).join('');
const grill = (w: number, color = '#7A4A2B') => [-0.5, 0, 0.5].map((k) => `<path d="M${n(k * w - 8)} -15l16 30" stroke="${color}" stroke-width="5" stroke-linecap="round" opacity=".7"/>`).join('');
const lacon = () => `<ellipse rx="38" ry="26" cy="3" fill="#C97F77"/><ellipse rx="38" ry="25" fill="#EDB3A8"/><path d="M-26 -8Q-4 -20 20 -10M-24 8Q0 0 26 6" stroke="#FBE3DC" stroke-width="5" fill="none" stroke-linecap="round"/>` + Array.from({ length: 9 }, () => circ(r(-25, 25), r(-14, 14), r(1.5, 2.8), C.tomate)).join('');
const oreja = () => at(0, 0, 0, `<g transform="translate(0 4)">${blob(27, '#7E4526', 0.25, 7)}</g>` + blob(26, '#B9703F', 0.25, 7) + `<path d="M-12 -6Q0 -16 12 -6M-10 7Q2 0 12 8" stroke="#E7B48A" stroke-width="4.5" fill="none" stroke-linecap="round"/>`);
const sepia = () => `<path d="M0 -78Q58 -58 54 14Q40 66 0 66T-54 14Q-58 -58 0 -78Z" fill="#DCC7A6"/><path d="M0 -78Q54 -58 50 10Q38 58 0 58T-50 10Q-54 -58 0 -78Z" fill="#FBF1DE"/>` + [-40, -14, 12, 38].map((y) => `<path d="M-30 ${y + 10}L30 ${y - 10}" stroke="#A9713B" stroke-width="7" stroke-linecap="round"/>`).join('');
const pez = (body: string, light: string, dark: string) => `<path d="M-58 0Q-20 -26 34 -8L58 -20L54 2L60 20L34 10Q-20 26 -58 0Z" fill="${dark}"/><path d="M-58 -2Q-20 -26 34 -9L56 -19L52 0L56 14L34 7Q-20 20 -58 -2Z" fill="${body}"/><path d="M-36 -6Q-8 -14 24 -5" stroke="${light}" stroke-width="5" fill="none" stroke-linecap="round"/>` + circ(-42, -4, 3, C.negro);
const filete = () => `<path d="M-60 0Q-20 -22 58 -4Q20 20 -60 0Z" fill="#B9C2C4"/><path d="M-60 -2Q-20 -22 58 -5Q20 12 -60 -2Z" fill="#F4F3EC"/><path d="M-40 -3Q0 -12 40 -4" stroke="#8FA0A6" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
const dado = () => blob(25, C.rebozadoOsc, 0.16, 8) + at(0, -3, 0, blob(24, C.rebozado, 0.16, 8) + crumbs(14, 12));
const chorizo = () => circ(1, 3, 25, '#7E2415') + circ(0, 0, 24, '#B8371F') + [[-9, -8], [8, -10], [10, 6], [-5, 9], [0, -1]].map(([x, y]) => circ(x!, y!, 3.4, '#EFA58D')).join('');
const morcilla = () => circ(1, 3, 28, '#1E1512') + circ(0, 0, 27, '#43281F') + Array.from({ length: 13 }, () => at(r(-17, 17), r(-17, 17), r(0, 180), `<ellipse rx="4.4" ry="2.4" fill="#F1E3CB"/>`)).join('');
const tiraPimiento = (color: string = C.tomate) => `<path d="M-34 6Q-12 -16 10 -4T36 -8" stroke="${color}" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M-28 2Q-10 -12 8 -4" stroke="#fff" stroke-opacity=".35" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
const finger = () => `<rect x="-52" y="-15" width="104" height="36" rx="17" fill="${C.rebozadoOsc}"/><rect x="-52" y="-18" width="104" height="34" rx="17" fill="${C.rebozado}"/>` + crumbs(42, 11, 16);
const cuna = () => `<path d="M-46 18L38 -26Q48 0 40 28Z" fill="#8A5A2B"/><path d="M-46 14L34 -26Q42 0 36 23Z" fill="#F7E2A0"/>` + circ(8, 4, 3, '#E2BF63') + circ(22, -6, 4, '#E2BF63') + circ(20, 13, 2.6, '#E2BF63');
const beicon = () => `<path d="M-60 -10Q-40 -26 -20 -10T20 -10T60 -10V10Q40 -6 20 10T-20 10T-60 10Z" fill="#A93A2A"/><path d="M-58 -2Q-40 -17 -20 -2T20 -2T58 -2" stroke="#F3C9B4" stroke-width="6" fill="none"/>`;
const lomo = () => `<ellipse rx="46" ry="29" cy="4" fill="#A8693C"/><ellipse rx="46" ry="28" fill="#E3B183"/>` + grill(44);
const aro = () => `<circle r="19" fill="none" stroke="${C.cebolla}" stroke-width="5"/><circle r="10" fill="none" stroke="${C.cebolla}" stroke-width="4"/>`;
const atun = () => blob(20, '#B98568', 0.22, 7) + `<path d="M-10 -5q10 -6 20 0M-9 4q9 -5 18 0" stroke="#E2BDA4" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
const nuez = () => blob(11, '#9A6437', 0.2, 7) + `<path d="M-5 0h10M0 -5v10" stroke="#D9A873" stroke-width="2.5"/>`;
const huevoCocido = () => circ(0, 0, 25, '#E8DFCC') + circ(0, -1, 24, C.clara) + circ(0, -1, 13, C.yema);
const tortilla = (rad: number) => circ(0, 5, rad, '#B9791F') + circ(0, 0, rad, '#EDB43E') + Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, d = rad * 0.82 * Math.sqrt((i + 0.5) / 16); return at(Math.cos(a) * d, Math.sin(a) * d, r(0, 180), `<ellipse rx="${n(rad * 0.15)}" ry="${n(rad * 0.09)}" fill="${i % 3 ? '#F6CE6B' : '#C98A2C'}"/>`); }).join('');
const corner = (body: string, x = 262, y = 262, k = 1) => at(x, y, 0, body, k);

/** Bocadillo: el relleno asoma entre los dos panes. */
const bocata = (fill: () => string, spots: number[] = [-98, -34, 32, 96], y = 24, under = '') =>
  board(at(196, 196, -8, baguette(under + spots.map((x, i) => at(x, y + (i % 2 ? 4 : 0), i % 2 ? 6 : -6, fill())).join('')), 1.05));
const verdes = (y = 30) => [-116, -70, -24, 22, 68, 112].map((x, i) => at(x, y, 0, `<path d="M-30 0Q-28 24 0 20T32 4Z" fill="${i % 2 ? C.hojaClara : C.hoja}"/>`)).join('');
const rojos = (y = 26) => [-104, -52, 0, 52, 104].map((x) => at(x, y, 0, `<ellipse rx="24" ry="11" fill="${C.tomate}"/>`)).join('');
const around = (count: number, rad: number, draw: (i: number) => string, k = 1, from = 0) => Array.from({ length: count }, (_, i) => { const a = from + (i / count) * 6.283; return at(Math.cos(a) * rad, Math.sin(a) * rad, (a * 180) / Math.PI + 90, draw(i), k); }).join('');
// ---- Piezas dibujadas a partir de las fotos del restaurante ----
/** Las raciones se sirven en plato blanco o negro, y algunas en la propia sartén. */
const negro = (food: string) => circ(200, 200, 188, '#0F0F0E') + circ(200, 200, 182, '#23231F') + `<circle cx="200" cy="200" r="150" fill="none" stroke="#3D3D37" stroke-width="4"/>` + food;
const sarten = (food: string, fondo: string) => `<rect x="2" y="172" width="396" height="56" rx="28" fill="none" stroke="${C.hierro}" stroke-width="14"/>` + circ(200, 200, 172, C.hierro) + circ(200, 200, 160, '#4A4843') + circ(200, 200, 150, fondo) + food;
const zona = (cx: number, cy: number, rx: number, ry: number, count: number, draw: (i: number) => string, k = 1) =>
  Array.from({ length: count }, (_, i) => { const a = i * 2.39996 + r(-0.2, 0.2), d = Math.sqrt((i + 0.4) / count); return at(cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, r(0, 360), draw(i), k); }).join('');
const gajo = () => `<path d="M-24 14L-18 -14Q2 -26 22 -10L26 12Q4 26 -24 14Z" fill="${C.patataOsc}"/><path d="M-24 10L-18 -15Q2 -26 21 -11L20 6Q0 18 -24 10Z" fill="${C.patata}"/>`;
const BRAVA = '#E8812B';
const salsa = (color: string, luz: string) => blob(20, color, 0.3, 8) + `<path d="M-9 -5q7 -7 14 -3" stroke="${luz}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
const brava = () => salsa(BRAVA, '#F9B878');
const alioli = () => salsa('#FFFBEA', '#E8DDBF');
/** Croqueta cilíndrica, como las de Barracu. */
const croq = () => `<rect x="-35" y="-17" width="70" height="38" rx="13" fill="#8A4A17"/><rect x="-35" y="-20" width="70" height="36" rx="13" fill="#B96C26"/>` + Array.from({ length: 10 }, () => circ(r(-27, 27), r(-13, 9), r(1.5, 2.8), rnd() > 0.5 ? '#DE9A4E' : '#8A4A17')).join('');
const crujiente = () => blob(23, '#A9671F', 0.34, 9) + at(0, -3, 0, blob(20, '#D18E3C', 0.34, 9) + circ(r(-8, 8), r(-8, 8), 3, '#F0BE74') + circ(r(-9, 9), r(-6, 8), 2.4, '#F0BE74'));
const rabas = () => `<path d="M-40 ${n(r(-4, 10))}Q-14 ${n(r(-30, -10))} 10 ${n(r(-4, 6))}T40 ${n(r(-10, 10))}" stroke="#B4591A" stroke-width="21" fill="none" stroke-linecap="round"/>`.replace(/(.*)/, (m) => m + at(0, -2, 0, m.replace('#B4591A', '#DB7F2C').replace('width="21"', 'width="16"')));
const orejaFrita = () => at(0, 3, 0, blob(20, '#4A1F12', 0.34, 6)) + blob(19, rnd() > 0.5 ? '#8C4225' : '#A85A30', 0.34, 6) + `<path d="M-9 -3Q0 -11 9 -4" stroke="#E0A878" stroke-width="4" fill="none" stroke-linecap="round"/>`;
const lonchaLacon = (k = 1) => at(0, 0, 0, blob(56, '#B9696A', 0.12, 9) + at(0, -3, 0, blob(54, '#E9A3A0', 0.12, 9)) + `<path d="M-34 -14Q-6 -30 30 -12M-32 12Q0 -4 34 16" stroke="#F8D3CE" stroke-width="6" fill="none" stroke-linecap="round"/>`, k);
const pimenton = (count: number, rad: number) => scatter(count, rad, () => circ(0, 0, r(1.6, 3.4), '#C23A1C'));
const chorizoEntero = () => `<ellipse rx="33" ry="22" cy="3" fill="#6E1A0D"/><ellipse rx="33" ry="21" fill="#B8331B"/><path d="M-31 -2h-7M31 -2h7" stroke="#6E1A0D" stroke-width="7" stroke-linecap="round"/><path d="M-18 -9Q-2 -16 14 -11" stroke="#F08A62" stroke-width="6" fill="none" stroke-linecap="round"/>`;
const trozoChorizo = () => `<rect x="-24" y="-14" width="48" height="31" rx="12" fill="#5E140D"/><rect x="-24" y="-16" width="48" height="29" rx="12" fill="#A32A1C"/><path d="M-13 -9h20" stroke="#E07A5E" stroke-width="5" stroke-linecap="round"/>`;
const rodaja = () => circ(1, 3, 19, '#4B2118') + circ(0, 0, 18, '#7E3D2B') + `<path d="M-8 -7q8 -7 15 -1" stroke="#B06B52" stroke-width="4" fill="none" stroke-linecap="round"/>`;
const gajoTomate = () => `<path d="M-32 10Q0 42 32 10L0 -26Z" fill="#A92C18"/><path d="M-27 7Q0 32 27 7L0 -20Z" fill="${C.tomateClaro}"/>` + circ(-9, 8, 2.6, '#F8D98B') + circ(9, 8, 2.6, '#F8D98B') + circ(0, 0, 2.6, '#F8D98B');
const espBlanco = () => `<rect x="-72" y="-12" width="144" height="26" rx="13" fill="#D3C793"/><rect x="-72" y="-14" width="144" height="25" rx="12.5" fill="#F5EFCF"/><path d="M-52 -6H40" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`;
const mojama = () => blob(11, rnd() > 0.5 ? '#A9857A' : '#C4A294', 0.3, 7);
const aceituna = () => circ(1, 2, 14, '#6E7A1E') + circ(0, 0, 13, '#A6AF3A') + circ(3, -1, 5, C.tomate);
const cabraDorada = (k = 1) => at(0, 0, 0, circ(0, 5, 46, '#C9B48A') + circ(0, 0, 45, '#FFFDF4') + blob(35, '#E9BE72', 0.16, 9) + blob(20, '#FFF6DE', 0.3, 8), k);
const patatas = (cx: number, cy: number, rx: number, ry: number, count: number) => zona(cx, cy, rx, ry, count, () => fry(r(56, 78)));
/** Hamburguesa abierta, con el pan apoyado a un lado y las patatas al otro, como sale de cocina. */
const semillas = (rad: number, count: number) => Array.from({ length: count }, (_, i) => { const a = i * 2.4, d = rad * Math.sqrt((i + 0.6) / count); return at(Math.cos(a) * d, Math.sin(a) * d, r(0, 180), `<ellipse rx="5" ry="3" fill="#F8E3B4"/>`); }).join('');
const abierta = (dentro: string, k = 1) => plate(patatas(286, 206, 62, 104, 24) +
  at(174, 236, 0, circ(0, 8, 84, '#A96426') + circ(0, 2, 83, '#EBC287') + dentro + at(-46, -84, -24, `<ellipse rx="76" ry="62" cy="8" fill="#7C3F16"/><ellipse rx="76" ry="61" fill="#C07934"/><path d="M-48 -26Q-22 -50 18 -46" stroke="#E7AF6E" stroke-width="9" fill="none" stroke-linecap="round"/>` + at(0, 0, 0, `<g transform="scale(1 .8)">${semillas(58, 24)}</g>`)), k), C.oliva, 1);
const lechugaFuera = () => [100, 130, 160, 40, 70, 15].map((g, i) => at(Math.cos((g * Math.PI) / 180) * 76, Math.sin((g * Math.PI) / 180) * 72, g - 90, `<g transform="scale(1 1)">${leaf(i % 2 ? C.hoja : C.hojaClara)}</g>`, 0.78)).join('');
const filetePlancha = (rad = 74) => circ(0, 5, rad, '#3E1D12') + at(0, 0, 0, blob(rad, '#6E3822', 0.05, 14)) + zona(0, 0, rad * 0.8, rad * 0.8, 16, () => circ(0, 0, r(2, 4), '#94573A'));
const quesoFundido = (rot = 0, w = 72) => at(0, 0, rot, `<path d="M${-w} ${-w * 0.8}Q0 ${-w * 0.95} ${w} ${-w * 0.8}Q${w * 1.06} 0 ${w * 0.9} ${w * 0.86}Q10 ${w * 1.12} ${-w * 0.9} ${w * 0.82}Q${-w * 1.08} 0 ${-w} ${-w * 0.8}Z" fill="#F5DC93"/><path d="M${-w * 0.6} ${w * 0.6}Q0 ${w * 0.8} ${w * 0.6} ${w * 0.6}" stroke="#FFF3C8" stroke-width="6" fill="none" stroke-linecap="round"/>`);
/** Tostajo: una rebanada larga de barra, en plato. */
const tostajo = (encima: string, lado = '') => plate(lado + at(200, 200, -10, `<path d="M-158 8Q-164 -48 -96 -56Q0 -70 100 -54Q162 -44 158 10Q150 56 92 60Q0 70 -98 58Q-150 52 -158 8Z" fill="#9C5A22"/><path d="M-152 2Q-156 -46 -94 -52Q0 -64 98 -50Q154 -42 152 4Q144 46 90 50Q0 60 -96 48Q-146 44 -152 2Z" fill="#F3D9A3"/>` + encima), C.oliva, 1);
const triangulo = (capas: string[], palo = false) => `<path d="M-56 -26H56L48 -6H-48Z" fill="#A9642A"/>` + capas.map((c, i) => `<path d="M-52 ${-4 + i * 9}q13 6 26 0t26 0t26 0t26 0" stroke="${c}" stroke-width="10" fill="none" stroke-linecap="round"/>`).join('') + `<path d="M-52 ${2 + capas.length * 9}H52L58 ${20 + capas.length * 9}H-58Z" fill="#C98A4B"/>` + (palo ? `<path d="M0 -64V-8" stroke="#D9B27A" stroke-width="5" stroke-linecap="round"/>` : '');
const panTostado = (k = 1) => at(0, 0, 0, `<rect x="-70" y="-66" width="140" height="138" rx="18" fill="#8E4E1D"/><rect x="-70" y="-70" width="140" height="136" rx="18" fill="#DDA258"/>` + zona(0, -2, 50, 48, 13, () => blob(16, '#A9642A', 0.4, 7)), k);

const dishArt: Record<string, () => string> = {
  // Combos
  'combos/lacon-bravas-y-oreja-a-la-plancha': () => plate(put_([[104, 158, -20], [112, 236, 30], [118, 196, 80]], () => lonchaLacon(0.86)) + zona(202, 202, 48, 104, 20, gajo) + zona(200, 196, 40, 90, 11, brava) + zona(292, 202, 40, 88, 22, orejaFrita), C.tomate, 1),
  'combos/calamares-alioli-y-croquetas': () => plate(zona(106, 200, 38, 82, 8, () => ring(0.98)) + zona(206, 202, 44, 100, 17, gajo) + zona(204, 196, 34, 80, 12, alioli) + put_([[292, 128, -8], [302, 170, 6], [300, 212, -6], [292, 254, 8]], croq) + corner(lemon(0.8), 142, 98), C.tomate, 1),
  'combos/chopitos-alioli-y-cazon': () => plate(zona(110, 202, 48, 92, 22, crujiente) + zona(204, 202, 42, 100, 17, gajo) + zona(202, 196, 34, 82, 12, alioli) + zona(292, 206, 40, 84, 14, dado, 0.92) + corner(lemon(0.8), 262, 100), C.tomate, 1),
  // Productos del mar
  'productos-del-mar/fritura-de-pescado': () => plate(zona(200, 206, 118, 96, 30, (i) => (i % 5 === 0 ? ring(0.8) : i % 4 === 1 ? at(0, 0, 0, pez(C.rebozado, '#F3C877', C.rebozadoOsc), 0.7) : crujiente())) + put_([[122, 166, 62, 1.08], [204, 150, 74, 1.12], [286, 172, 84, 1.08]], prawn) + corner(lemon(1.05), 270, 268), '#2F5D7C', 1),
  'productos-del-mar/chopitos': () => plate(zona(196, 212, 108, 96, 42, crujiente) + corner(lemon(1.05), 258, 112), '#2F5D7C', 1),
  'productos-del-mar/sepia-a-la-plancha': () => plate(at(180, 190, -24, sepia(), 1.18) + corner(lemon(0.95), 270, 256) + scatter(8, 80, parsley), '#2F5D7C'),
  'productos-del-mar/rabas-de-calamar': () => negro(zona(182, 204, 112, 112, 34, rabas) + corner(circ(0, 0, 46, '#8D8D88') + circ(0, 0, 41, '#D9D9D3') + circ(0, 0, 34, '#FFFDF2'), 282, 176)),
  'productos-del-mar/boquerones-fritos': () => plate([-64, -32, 0, 32, 64].map((y, i) => at(196 + (i % 2) * 14, 194 + y, -14, pez(C.rebozado, '#F3C877', C.rebozadoOsc), 1.2)).join('') + corner(lemon(0.85), 278, 264), '#2F5D7C'),
  'productos-del-mar/boquerones-en-vinagre': () => plate(circ(200, 200, 132, '#F3EDC6') + Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * 6.283; return at(200 + Math.cos(a) * 88, 200 + Math.sin(a) * 88, (a * 180) / Math.PI, filete(), 0.86); }).join('') + zona(200, 200, 30, 30, 9, aceituna) + scatter(12, 118, () => circ(0, 0, 2.6, C.hoja)), '#2F5D7C', 1),
  'productos-del-mar/calamares': () => negro(zona(200, 194, 108, 104, 22, () => ring(1.12)) + corner(lemon(1.05), 136, 286)),
  'productos-del-mar/gambon-a-la-plancha': () => plate(put_([[142, 146, 0, 1.15], [250, 140, 40, 1.15], [138, 244, -40, 1.15], [250, 244, 10, 1.15]], prawn) + corner(lemon(0.95), 198, 196) + scatter(7, 100, parsley), '#2F5D7C'),
  'productos-del-mar/cazon-adobado': () => plate(zona(206, 208, 108, 104, 27, dado, 1.02) + corner(lemon(1.05), 100, 116), '#2F5D7C', 1),
  // Ensaladas
  'ensaladas/ensalada-barracu': () => plate(around(9, 84, (i) => leaf(i % 2 ? C.hoja : C.hojaClara), 0.95).replace(/^/, '<g transform="translate(200 200)">') + '</g>' + put_([[112, 232, 20, 1.2], [292, 214, -30, 1.2], [262, 292, 20, 1.05]], gajoTomate) + put_([[134, 160, -30, 1.25], [256, 146, 24, 1.2], [168, 254, 70, 1.25], [236, 250, 110, 1.25], [282, 180, 60, 1.05]], jamon) + zona(200, 210, 96, 86, 9, nuez) + zona(170, 236, 60, 40, 4, () => tiraPimiento('#A6602C'), 0.6) + at(206, 176, 0, cabraDorada(1.05)) + `<path d="M88 188Q120 150 150 190T206 176T258 206T312 180M110 268Q150 236 178 270T244 262T296 282M172 150Q200 190 240 158" fill="none" stroke="#2A130C" stroke-width="7" stroke-linecap="round"/>`, C.oliva, 1),
  'ensaladas/ensalada-mixta': () => plate(`<g transform="translate(200 200)">` + around(12, 90, (i) => leaf(i % 2 ? '#B9D08A' : C.hojaClara), 1) + around(6, 48, () => leaf('#D3E2AE'), 1) + '</g>' + put_([[118, 122, -40, 1.35], [282, 122, 40, 1.35], [118, 284, 220, 1.35], [286, 280, 140, 1.35]], gajoTomate) + zona(200, 200, 84, 72, 40, mojama) + put_([[112, 204], [290, 202]], huevoCocido) + put_([[158, 270], [250, 128]], aro) + at(200, 200, -14, espBlanco()) + at(204, 200, 66, espBlanco()), C.oliva, 1),
  'huevos-rotos/huevos-rotos': () => sarten(zona(200, 204, 134, 130, 34, gajo) + at(178, 176, 10, egg(1.5)) + at(238, 246, 70, egg(1.35)) + put_([[104, 150, 30], [96, 206, 80], [126, 268, -20], [176, 312, 10], [262, 118, -30], [304, 170, 60], [312, 232, 100], [212, 98, 10], [284, 300, 40], [150, 104, -40]], trozoChorizo), '#5A4A38'),
  'salchipapas/salchipapas': () => plate(patatas(200, 206, 116, 112, 52) + put_([[112, 268], [292, 162]], () => salsa('#FFFBEA', '#E8DDBF')) + put_([[232, 296], [262, 306]], () => salsa('#4A1A10', '#8A4A38')) + put_([[122, 118], [288, 274]], brava) + zona(204, 176, 84, 76, 24, rodaja) + put_([[104, 176], [292, 226], [160, 288]], rodaja), C.yema, 1),
  // Raciones
  'raciones/oreja-a-la-plancha': () => negro(zona(202, 192, 118, 112, 50, orejaFrita) + corner(circ(0, 0, 38, '#FFFBEA') + at(12, 12, 0, blob(20, '#E9A83C', 0.2, 8)), 122, 280)),
  'raciones/cachopo-de-ternera-trinchado': () => plate(patatas(122, 176, 52, 92, 20) + [[262, 104, -14, 0.8], [254, 144, -8, 0.95], [248, 184, -10, 1.02], [244, 224, -6, 1.02], [236, 264, -8, 0.92], [226, 300, -4, 0.76]].map(([x, y, a, k]) => at(x!, y!, a!, `<path d="M-84 -14Q-40 -26 4 -20T86 -10Q92 8 80 20Q20 30 -30 24T-84 14Q-94 0 -84 -14Z" fill="#8A4A17"/><path d="M-84 -18Q-40 -30 4 -24T86 -14Q90 0 80 8Q20 16 -30 12T-84 4Q-92 -6 -84 -18Z" fill="#C47A2C"/>${crumbs(66, 10, 14)}<path d="M-76 12Q-20 22 78 13" stroke="#6B3A2A" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M-60 17Q0 25 62 18" stroke="#FBE6A8" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-34 21Q0 26 34 21" stroke="#C8402F" stroke-width="4" fill="none" stroke-linecap="round"/>`, k!)).join(''), C.oliva, 1),
  'raciones/patatas-bravioli': () => plate(zona(200, 204, 122, 116, 40, gajo) + zona(144, 196, 50, 86, 17, alioli) + zona(258, 200, 48, 84, 17, brava) + zona(144, 196, 46, 80, 7, () => circ(0, 0, 2.4, C.hoja)), C.oliva, 1),
  'raciones/patatas-bravas': () => negro(zona(200, 200, 126, 122, 44, gajo) + zona(200, 194, 106, 98, 26, brava)),
  'raciones/patatas-alioli': () => plate(zona(200, 204, 122, 116, 42, gajo) + zona(200, 196, 98, 88, 28, alioli) + zona(200, 196, 90, 80, 14, () => circ(0, 0, 2.4, C.hoja)), C.yema, 1),
  'raciones/chorizos-al-infierno': () => sarten(circ(200, 200, 136, '#C98A2C') + circ(200, 200, 128, '#A86A1C') + put_([[132, 112, 30], [204, 96, 80], [274, 120, 20], [104, 174, 100], [170, 166, 40], [240, 178, 110], [302, 188, 70], [112, 240, 20], [182, 236, 80], [252, 246, 30], [148, 298, 120], [222, 304, 10], [286, 290, 60]], chorizoEntero) + scatter(16, 130, () => circ(0, 0, 4, '#F0C35A')), '#8A5418'),
  'raciones/lacon-a-la-gallega': () => circ(200, 200, 186, '#A8682F') + circ(200, 200, 178, '#D9A763') + circ(200, 200, 160, '#C98F4C') + `<g transform="translate(200 206)">` + around(9, 98, () => lonchaLacon(1.02), 1) + '</g>' + at(200, 206, 0, lonchaLacon(1.15)) + pimenton(70, 142) + zona(204, 172, 54, 50, 14, gajo, 1.05) + zona(204, 172, 50, 46, 18, () => circ(0, 0, r(1.6, 3), '#C23A1C')),
  'raciones/croquetas-de-jamon': () => plate(zona(200, 132, 104, 44, 22, gajo) + put_([[102, 196, 82, 1.12], [144, 208, 88, 1.12], [186, 212, 90, 1.12], [228, 210, 92, 1.12], [270, 204, 94, 1.12], [306, 188, 100, 1.05], [156, 284, 8, 1.12], [240, 284, -6, 1.12]], croq), C.oliva, 1),
  'raciones/morcilla-de-burgos': () => plate(put_([[148, 144], [212, 126], [266, 172], [130, 210], [256, 236], [186, 262]], morcilla) + put_([[196, 184, 10, 1.1], [200, 212, -14, 1.1], [172, 200, 60]], () => tiraPimiento()), C.oliva),
  'raciones/fingers-de-pollo': () => negro(at(112, 190, 0, `<path d="M10 -86Q-50 -60 -56 4Q-52 72 6 70Q36 50 26 0T10 -86Z" fill="#5E2016"/><path d="M-28 -20Q-34 6 -26 28" stroke="#A85A44" stroke-width="7" fill="none" stroke-linecap="round"/>`) + put_([[226, 92, 30, 1.2], [270, 134, 40, 1.2], [214, 150, 64, 1.2], [304, 194, 84, 1.2], [256, 206, 74, 1.2], [206, 214, 60, 1.2], [180, 286, 24, 1.2], [244, 286, 38, 1.2]], finger)),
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
  'tostajos/tostajo-matrimonio': () => tostajo(put_([[-112, 0, 0, 0.9], [-38, 0, 30, 0.9], [38, 0, 0, 0.9], [112, 0, 60, 0.9]], tomato) + put_([[-86, -14, -64, 1.05], [-34, -8, -70, 1.05], [20, -10, -66, 1.05], [74, -8, -72, 1.05]], filete) + put_([[-60, 6, -66], [-8, 8, -70], [48, 6, -66], [102, 8, -70]], () => `<path d="M-56 0Q-16 -14 56 -2Q16 14 -56 0Z" fill="#7A4632"/><path d="M-36 -2Q0 -8 36 -1" stroke="#B98066" stroke-width="3" fill="none"/>`)),
  'tostajos/tostajo-de-carne': () => tostajo(put_([[-96, 8, 0, 1.2], [-6, 12, 6, 1.2], [88, 8, -4, 1.2]], lomo) + put_([[-86, -4, 20], [0, -2, -8], [84, -4, 12]], () => `<path d="M-44 -24H42L48 18L10 30L-46 20Z" fill="#F6E08F"/><path d="M-28 -12H24" stroke="#FFF6CF" stroke-width="6" stroke-linecap="round"/>`) + put_([[-62, -14, -8, 1.05], [56, -4, 12, 1.15]], () => `<path d="M-84 -8Q-52 -32 4 -18T86 6Q58 24 4 14T-84 -8Z" fill="#2C3D17"/><path d="M-82 -10Q-50 -31 4 -19T80 2Q54 14 4 7T-82 -10Z" fill="#55702B"/><path d="M-56 -14Q-24 -22 10 -10" stroke="#93AC58" stroke-width="5" fill="none" stroke-linecap="round"/>`)),
  'tostajos/tostajo-ahumado': () => tostajo(`<path d="M-142 0Q-146 -44 -90 -50Q0 -62 94 -48Q146 -40 142 4Q134 42 86 46Q0 56 -92 45Q-136 40 -142 0Z" fill="#FFFDF7"/>` + [-104, -52, 0, 52, 104].map((x, i) => at(x, i % 2 ? 4 : -4, 78, `<path d="M-54 -26Q0 -42 54 -24Q62 20 0 32T-54 -26Z" fill="#D9602F"/><path d="M-52 -27Q0 -42 52 -25Q58 14 0 25T-52 -27Z" fill="#F08650"/><path d="M-38 -18Q0 -30 40 -16M-34 -2Q0 -14 38 0" stroke="#FBC49E" stroke-width="5" fill="none" stroke-linecap="round"/>`)).join('')),
  'tostajos/tostajo-de-jamon': () => tostajo(put_([[-110, 0, 0, 0.8], [112, 0, 40, 0.8]], tomato) + put_([[-84, 0, 80, 1.2], [90, 4, 96, 1.2], [4, 34, 0, 1.1], [0, -36, 6, 1.05]], jamon) + put_([[-54, 0, 10, 1.05], [48, 2, 70, 1.05]], egg), patatas(196, 296, 90, 24, 16)),
  'tostajos/tostajo-de-atun': () => tostajo(zona(0, 0, 138, 44, 90, mojama) + `<path d="M-126 -12Q-96 -34 -62 -8T0 -10T66 0T128 4" stroke="#7E1310" stroke-width="30" fill="none" stroke-linecap="round"/><path d="M-126 -15Q-96 -37 -62 -11T0 -13T66 -3T128 1" stroke="#BF231B" stroke-width="24" fill="none" stroke-linecap="round"/><path d="M-110 -24Q-92 -32 -70 -18M-10 -18Q20 -22 50 -8" stroke="#EE8272" stroke-width="5" fill="none" stroke-linecap="round"/>`),
  // Hamburguesas
  'hamburguesas/hamburguesa-caramelizada': () => abierta(lechugaFuera() + circ(20, 26, 60, C.tomate) + at(12, 6, 0, filetePlancha(76)) + zona(12, 0, 58, 52, 14, () => tiraPimiento('#9A5422'), 0.6) + at(26, 2, 0, cabraDorada(1.02))),
  'hamburguesas/hamburguesa-barracu': () => abierta(lechugaFuera() + circ(16, 34, 56, C.tomate) + at(10, 14, 0, filetePlancha(76)) + at(16, 26, 0, blob(76, '#EFA9A4', 0.07, 11)) + at(14, 18, 14, quesoFundido(0, 70)) + at(12, 2, 0, filetePlancha(62)) + at(16, 4, -8, quesoFundido(0, 54)) + at(64, -14, 40, jamon(0.95)) + at(46, 40, 100, jamon(0.7)) + at(24, 4, 20, egg(1.3))),
  'hamburguesas/hamburguesa-de-pollo-crujiente': () => abierta(lechugaFuera() + circ(0, 34, 52, C.tomate) + at(10, 20, 10, quesoFundido(0, 70)) + at(14, 12, 0, blob(74, '#6E3513', 0.1, 14) + at(0, -4, 0, blob(71, '#A9601F', 0.1, 14)) + crumbs(52, 50, 34)) + put_([[-40, 34], [66, -30]], aro) + put_([[2, -6, 28, 1.3], [26, 22, 22, 1.3], [44, -24, 34, 1.05]], beicon)),
  'hamburguesas/hamburguesa-junior': () => abierta(at(10, 12, 0, filetePlancha(74)) + at(14, 8, 10, quesoFundido(0, 58)), 0.88),
  // Sándwiches
  'sandwiches/sandwich-especial-barracu': () => plate([8, 98, 188, 278].map((g) => at(200, 200, g, at(0, -118, 0, triangulo([C.hojaClara, '#EFA9A4', C.queso, C.tomate], true), 0.94))).join('') + patatas(200, 200, 52, 52, 24), C.yema, 1),
  'sandwiches/sandwich-vegetal': () => plate(patatas(282, 212, 58, 106, 28) + at(150, 210, -12, at(6, 34, 0, `<rect x="-72" y="-66" width="144" height="132" rx="18" fill="#E9C58C"/>`) + [[-52, 88], [0, 96], [52, 88]].map(([x, y], i) => at(x!, y!, 90, leaf(i % 2 ? '#D3E2AE' : C.hojaClara), 0.9)).join('') + put_([[-44, 78, 0, 1], [36, 82, 0, 1]], () => circ(0, 0, 26, '#C8402F')) + at(-8, 84, 80, espBlanco(), 0.5) + at(20, 86, 84, espBlanco(), 0.5) + at(-34, 84, 0, huevoCocido()) + at(66, 72, 0, atun()) + at(0, -10, 0, panTostado(1.06))), C.yema, 1),
  'sandwiches/sandwich-mixto': () => plate(patatas(286, 200, 58, 104, 28) + [[142, 134, -8], [146, 262, 8]].map(([x, y, a]) => at(x!, y!, a!, `<path d="M-86 40L-74 -56Q-70 -66 -58 -60L88 30Q94 44 80 46H-76Q-88 48 -86 40Z" fill="#A9642A"/><path d="M-80 30L-70 -54Q-66 -62 -56 -56L80 26Q84 32 76 34H-72Q-80 36 -80 30Z" fill="#E0A95F"/>${put_([[-44, 6], [-10, 14], [24, 22], [-54, -28]], () => blob(12, '#B8742F', 0.4, 7))}<path d="M-78 42H78" stroke="#EFA9A4" stroke-width="11" stroke-linecap="round"/><path d="M-74 51H74" stroke="#F6DD94" stroke-width="8" stroke-linecap="round"/><path d="M-78 61H78" stroke="#C98A4B" stroke-width="13" stroke-linecap="round"/>`)).join(''), C.yema, 1),
  // Encargos
  'encargos/paella-mixta': () => sarten(scatter(110, 142, () => `<ellipse rx="6" ry="2.6" fill="${rnd() > 0.5 ? '#EFA93C' : '#B9701C'}"/>`) + scatter(22, 134, () => circ(0, 0, 5, C.hoja)) + put_([[140, 140, -20, 0.86], [262, 132, 40, 0.86], [268, 262, 120, 0.86], [142, 268, 210, 0.86], [200, 196, 10, 0.86]], prawn) + scatter(9, 120, () => at(0, 0, 0, blob(13, '#A85A22', 0.3, 7))) + Array.from({ length: 8 }, (_, i) => at(200 + Math.cos(i * 0.785 + 0.4) * 122, 200 + Math.sin(i * 0.785 + 0.4) * 122, i * 30, lemon(0.82))).join(''), '#D98A22'),
  'encargos/tortilla-de-patatas': () => plate(at(200, 200, 0, tortilla(122)), C.yema, 1),
};
/** El dibujo de cada categoría es el de uno de sus platos. */
const portada: Record<string, string> = {
  combos: 'lacon-bravas-y-oreja-a-la-plancha', 'productos-del-mar': 'fritura-de-pescado', ensaladas: 'ensalada-barracu', 'huevos-rotos': 'huevos-rotos',
  salchipapas: 'salchipapas', raciones: 'cachopo-de-ternera-trinchado', bocadillos: 'bocadillo-barracu', tostajos: 'tostajo-de-carne',
  hamburguesas: 'hamburguesa-barracu', sandwiches: 'sandwich-especial-barracu', encargos: 'paella-mixta',
};
const bodies: Record<string, string> = {};
categories.forEach((c, i) => c.dishes.forEach((d, j) => {
  const key = `${c.slug}/${slugify(d.name)}`;
  if (!dishArt[key]) throw new Error(`Falta el dibujo de ${key} en scripts/make-plates.ts`);
  seed = 5000 + i * 131 + j * 17;
  bodies[key] = dishArt[key]!();
  writeFileSync(`${OUT}/carta/${key.replace('/', '--')}.svg`, svg(bodies[key]!));
}));

for (const c of categories) {
  if (!portada[c.slug]) throw new Error(`Falta elegir el dibujo de la categoría ${c.slug} en scripts/make-plates.ts`);
  bodies[c.slug] = bodies[`${c.slug}/${portada[c.slug]}`]!;
  writeFileSync(`${OUT}/${c.slug}.svg`, svg(bodies[c.slug]!));
}
// Flan casero con nata y caramelo
seed = 1847;
const flan = () => `<ellipse rx="60" ry="52" cy="6" fill="#7A3A10" opacity=".35"/><path d="M-52 10Q-52 -40 0 -42T52 10Q50 36 0 38T-52 10Z" fill="#B8741E"/>` + circ(0, -4, 47, '#F3C56A') + circ(0, -5, 40, '#C86F18') + `<path d="M-26 -12Q-20 -30 2 -33" stroke="#F2B45E" stroke-width="6" fill="none" stroke-linecap="round"/>`;
bodies.postre = plate(at(200, 206, 0, blob(122, '#C9741A', 0.08, 12)) + at(128, 204, 0, flan(), 1.12) + at(274, 204, 0, flan(), 1.12) + [[200, 112], [196, 150], [206, 186], [196, 222], [206, 258], [200, 292]].map(([x, y]) => at(x!, y!, r(0, 90), blob(29, '#E9E1CE', 0.16) + at(0, -3, 0, blob(27, '#FFFEFA', 0.16)))).join('') + `<path d="M196 112Q222 150 194 178T206 240T200 290" stroke="#8A3A12" stroke-width="9" fill="none" stroke-linecap="round" stroke-dasharray="26 16"/>`, C.tomate, 1);
writeFileSync(`${OUT}/postre.svg`, svg(bodies.postre));

// Letra de la web convertida en trazos, para que se vea igual en cualquier sitio
const font = (file: string) => create(readFileSync(`node_modules/@fontsource/${file}`));
const sans = font('lato/files/lato-latin-700-normal.woff') as any;
const text = (f: any, str: string, x: number, y: number, size: number, fill: string) => {
  const k = size / f.unitsPerEm;
  const glyphs = [...str].map((ch) => f.glyphForCodePoint(ch.codePointAt(0)!));
  let pen = x / k - glyphs.reduce((w: number, g: any) => w + g.advanceWidth, 0) / 2;
  return `<g transform="translate(0 ${y}) scale(${k} ${-k})" fill="${fill}">${glyphs.map((g: any) => { const out = `<path transform="translate(${n(pen)} 0)" d="${g.path.toSVG()}"/>`; pen += g.advanceWidth; return out; }).join('')}</g>`;
};

/** Logo centrado en (x, y) con el ancho dado. */
const mark = (l: typeof logo, x: number, y: number, w: number, fill: string) => `<path transform="translate(${n(x - w / 2)} ${n(y - (l.height * w) / l.width / 2)}) scale(${w / l.width})" fill="${fill}" fill-rule="evenodd" d="${l.path}"/>`;

// Icono de la pestaña del navegador
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#EEF3E6"/>${mark(logoB, 32, 32, 48, C.oliva)}</svg>`;
writeFileSync('public/favicon.svg', icon);
await sharp(Buffer.from(icon), { density: 288 }).resize(48, 48).png().toFile('public/favicon-48.png');
await sharp(Buffer.from(icon.replace(' rx="14"', '')), { density: 600 }).resize(180, 180).png().toFile('public/apple-touch-icon.png');

// Imagen para compartir (1200×630): hojas de la carta, platos a los lados y el nombre en el centro (aguanta un recorte cuadrado)
const put = (slug: string, x: number, y: number, s: number, rot = 0) => `<g transform="translate(${x} ${y}) scale(${s}) rotate(${rot} 200 200)">${bodies[slug]}</g>`;
/** Pega una imagen aunque se salga por los bordes. */
const layer = async (file: string, w: number, x: number, y: number) => {
  const { data, info } = await sharp(file).resize(w).toBuffer({ resolveWithObject: true });
  const left = Math.max(0, -x), top = Math.max(0, -y);
  const input = await sharp(data).extract({ left, top, width: Math.min(info.width - left, 1200 - Math.max(0, x)), height: Math.min(info.height - top, 630 - Math.max(0, y)) }).toBuffer();
  return { input, left: Math.max(0, x), top: Math.max(0, y) };
};
const leaf_ = (name: string, w: number, x: number, y: number) => layer(`src/assets/hojas/${name}.webp`, w, x, y);
const dish_ = (name: string, w: number, x: number, y: number) => layer(`src/assets/fotos/${name}.webp`, w, x, y);
await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#EEF3E6' } }).composite(await Promise.all([
  leaf_('td', 420, 560, 0), leaf_('ti', 230, 250, 0), leaf_('bi', 260, 270, 210), leaf_('bd', 330, 600, 105),
  dish_('productos-del-mar--fritura-de-pescado', 400, -90, -70), dish_('huevos-rotos--huevos-rotos', 380, -40, 300), dish_('ensaladas--ensalada-barracu', 380, 900, -90), dish_('hamburguesas--hamburguesa-barracu', 400, 850, 270),
  { input: Buffer.from(svg(mark(logo, 600, 300, 520, C.oliva) + text(sans, 'Cocina casera en Fuenlabrada', 600, 402, 37, '#1A1A1A'), 1200, 630)), left: 0, top: 0 },
])).png({ palette: true }).toFile('src/assets/img/og.png');

if (process.argv[2]) {
  const names = Object.keys(bodies), cols = 10, rows = Math.ceil(names.length / cols);
  await sharp(Buffer.from(svg(`<rect width="${cols * 410}" height="${rows * 410}" fill="#FAF8F2"/>` + names.map((k, i) => put(k, 5 + (i % cols) * 410, 5 + Math.floor(i / cols) * 410, 1)).join(''), cols * 410, rows * 410))).resize(1640).png().toFile(process.argv[2]);
}
console.log(`✓ ${Object.keys(bodies).length} platos dibujados`);
