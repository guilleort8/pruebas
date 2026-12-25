/** Búsqueda en la carta: sin acentos y con margen para erratas. */
import { normalize } from '../data/menu';

/** ¿Se parecen dos palabras? Admite una letra de más, de menos o cambiada ("croqeta"). */
function close(a: string, b: string): boolean {
  if (a.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}
const EMPTY = new Set(['de', 'la', 'el', 'con', 'a', 'y', 'un', 'una', 'los', 'las', 'del', 'al', 'en']);

/** Otras formas de llamar a lo mismo. Vale lo escrito o su equivalente: "ham" encuentra jamón y también hamburguesa. */
const SAME: Record<string, string> = { bacon: 'beicon', ham: 'jamon', bocata: 'bocadillo', bocatas: 'bocadillo', burguer: 'hamburguesa', burger: 'hamburguesa', papa: 'patata', papas: 'patata', gamba: 'gambon', gambas: 'gambon', croketa: 'croqueta', croketas: 'croqueta', cocreta: 'croqueta', cocretas: 'croqueta', adobo: 'adobad' };

/** Quien usa la web traducida suele buscar en inglés. Solo se prueba si no hay nada con lo que ha escrito. */
const ENGLISH: Record<string, string> = { cheese: 'queso', chicken: 'pollo', squid: 'calamar', fish: 'pescado', seafood: 'mar', prawn: 'gambon', shrimp: 'gambon', pork: 'lomo', beef: 'ternera', egg: 'huevo', eggs: 'huevo', potato: 'patata', potatoes: 'patata', fries: 'patata', salad: 'ensalada', sausage: 'salchicha', omelette: 'tortilla', rice: 'paella', cuttlefish: 'sepia', anchovy: 'boqueron', anchovies: 'boqueron', ear: 'oreja', kids: 'junior' };

/** Devuelve la función que decide si un texto encaja. Solo admite erratas si no hay ninguna coincidencia exacta. */
export function matcher(query: string, texts: string[]): (text: string) => boolean {
  const words = normalize(query).split(/\s+/).filter((w) => w && !EMPTY.has(w));
  const exact = (t: string) => words.every((w) => t.includes(w) || (Object.hasOwn(SAME, w) && t.includes(SAME[w]!)));
  if (!words.length || texts.some(exact)) return exact;
  const spanish = words.map((w) => ENGLISH[w] ?? ENGLISH[w.replace(/s$/, '')] ?? SAME[w] ?? SAME[w.replace(/s$/, '')] ?? w), translated = (t: string) => spanish.every((w) => t.includes(w));
  if (texts.some(translated)) return translated;
  return (t) => { const list = t.match(/[a-z]+/g) ?? []; return words.every((w) => list.some((x) => x.startsWith(w) || close(w, x) || close(w, x.replace(/s$/, '')))); };
}
/** Cosas que se buscan y no son platos. */
export const asksDailyMenu = (q: string) => /\bmenu/.test(normalize(q));
export const asksAllergens = (q: string) => /\b(sin (altramu|apio|cacahuet|crustac|frutos|gluten|huevo|lact|leche|marisco|molusco|mostaza|pescado|sesamo|soja|sulfito|trigo)|celiac|alerg|intoler|lactosa|gluten)/.test(normalize(q));
