/** Búsqueda en la carta: sin acentos y con margen para erratas. */
import { normalize } from '../data/menu';

/** ¿Se parecen dos palabras? Admite una letra de más, de menos o cambiada ("croqeta"). */
function close(a: string, b: string): boolean {
  if (a.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}
const EMPTY = new Set(['de', 'la', 'el', 'con', 'a', 'y', 'un', 'una', 'los', 'las', 'del', 'al', 'en', 'para', 'por', 'algo', 'comida', 'plato', 'platos', 'hoy', 'dia', 'french', 'with', 'and']);

const PORK = 'cerdo|lomo|jamon|beicon|panceta|lacon|oreja|chorizo|morcilla|salchich';
/** Otras formas de llamar a lo mismo. Vale lo escrito o su equivalente: "ham" encuentra jamón y también hamburguesa. */
const SAME: Record<string, string> = { bacon: 'beicon', ham: 'jamon', bocata: 'bocadillo', bocatas: 'bocadillo', burguer: 'hamburguesa', burger: 'hamburguesa', papa: 'patata', papas: 'patata', gamba: 'gambon', gambas: 'gambon', croketa: 'croqueta', croketas: 'croqueta', cocreta: 'croqueta', cocretas: 'croqueta', adobo: 'adobad', cerdo: PORK, peque: 'infantil', peques: 'infantil', infantiles: 'infantil' };

/** Quien usa la web traducida suele buscar en inglés. Solo se prueba si no hay nada con lo que ha escrito. */
const ENGLISH: Record<string, string> = { cheese: 'queso', goat: 'cabra', tuna: 'atun', salmon: 'salmon', croquette: 'croqueta', toast: 'tostajo', chips: 'patata', fried: 'frit', grilled: 'plancha', ham: 'jamon', bacon: 'beicon', shellfish: 'marisco', steak: 'ternera', chicken: 'pollo', squid: 'calamar', fish: 'pescado', seafood: 'mar', prawn: 'gambon', shrimp: 'gambon', pork: PORK, beef: 'ternera', egg: 'huevo', eggs: 'huevo', potato: 'patata', potatoes: 'patata', fries: 'patata', salad: 'ensalada', sausage: 'salchicha', omelette: 'tortilla', rice: 'paella', cuttlefish: 'sepia', anchovy: 'boqueron', anchovies: 'boqueron', ear: 'oreja', kids: 'junior' };

/** "menos de 12", "hasta 10 €", "12 euros" → 12 */
const LIMIT = /(?:\b(?:por |de )?(?:menos de|hasta|maximo|max)\s+(\d+(?:[.,]\d+)?)\s*(?:€|euros?\b)?|\b(?:por |de )?(\d+(?:[.,]\d+)?)\s*(?:€|euros?\b)(?: o menos)?)/;
export function priceLimit(query: string): number {
  const m = normalize(query).match(LIMIT);
  return m ? Number((m[1] ?? m[2])!.replace(',', '.')) : Infinity;
}
/** Respuesta para lo que la carta no puede contestar buscando. */
export function advice(query: string): string {
  const q = normalize(query);
  if (/\b(vegetarian|vegan|sin carne)/.test(q)) return 'La carta no marca los platos vegetarianos. Pregúntanos cuáles no llevan carne ni pescado.';
  if (/\b(barat|economic|cheap)/.test(q)) return 'Escribe hasta cuánto quieres gastar por plato. Por ejemplo: «menos de 10 €».';
  return '';
}
/** Devuelve la función que decide si un texto encaja. Solo admite erratas si no hay ninguna coincidencia exacta. */
export function matcher(query: string, texts: string[]): (text: string) => boolean {
  const typed = normalize(query).replace(LIMIT, ' ').split(/\s+/).filter(Boolean);
  let words = typed.filter((w) => !EMPTY.has(w) && !/^\d+$/.test(w)); // "paella para 6" es "paella"
  if (words.length > 1) words = words.filter((w) => !/^menus?$/.test(w)); // "menú infantil" son los platos de niños
  if (!words.length && typed.length) words = typed;
  const has = (t: string, any: string) => any.split('|').some((x) => t.includes(x)); // "lomo|jamon": vale cualquiera
  const exact = (t: string) => words.every((w) => t.includes(w) || (Object.hasOwn(SAME, w) && has(t, SAME[w]!)));
  if (!words.length || texts.some(exact)) return exact;
  const spanish = words.map((w) => ENGLISH[w] ?? ENGLISH[w.replace(/s$/, '')] ?? SAME[w] ?? SAME[w.replace(/s$/, '')] ?? w), translated = (t: string) => spanish.every((w) => has(t, w));
  if (texts.some(translated)) return translated;
  return (t) => { const list = t.match(/[a-z]+/g) ?? []; return words.every((w) => list.some((x) => x.startsWith(w) || close(w, x) || close(w, x.replace(/s$/, '')))); };
}
/** Cosas que se buscan y no son platos. */
export const asksDailyMenu = (q: string) => /\bmenu/.test(normalize(q));
export const asksAllergens = (q: string) => /\b(sin (altramu|apio|cacahuet|crustac|frutos|gluten|huevo|lact|harina|leche|marisco|molusco|mostaza|pescado|sesamo|soja|sulfito|trigo)|celiac|coeliac|alerg|allerg|intoler|trazas|lactos|gluten|nuts?\b|dairy)/.test(normalize(q));
