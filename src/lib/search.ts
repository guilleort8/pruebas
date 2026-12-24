/** Búsqueda en la carta: sin acentos y con margen para erratas. */
import { normalize } from '../data/menu';

/** ¿Se parecen dos palabras? Admite una letra de más, de menos o cambiada ("croqeta"). */
function close(a: string, b: string): boolean {
  if (a.length < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}
const EMPTY = new Set(['de', 'la', 'el', 'con', 'a', 'y', 'un', 'una', 'los', 'las', 'del', 'al']);

/** Devuelve la función que decide si un texto encaja. Solo admite erratas si no hay ninguna coincidencia exacta. */
export function matcher(query: string, texts: string[]): (text: string) => boolean {
  const words = normalize(query).split(/\s+/).filter((w) => w && !EMPTY.has(w));
  const exact = (t: string) => words.every((w) => t.includes(w));
  if (!words.length || texts.some(exact)) return exact;
  return (t) => { const list = t.match(/[a-z]+/g) ?? []; return words.every((w) => list.some((x) => x.startsWith(w) || close(w, x) || close(w, x.replace(/s$/, '')))); };
}
/** Cosas que se buscan y no son platos. */
export const asksDailyMenu = (q: string) => /\bmenu/.test(normalize(q));
export const asksAllergens = (q: string) => /\b(sin (g|h|l|m|p|s)|celiac|alerg|intoler|lactosa|gluten)/.test(normalize(q));
