/** Alérgenos que la persona ha pedido ocultar. Se recuerdan en su dispositivo y siempre se ven en pantalla. */
import { allergenLabels, type Allergen } from '../data/menu';
import { toast } from './list';
import { announce } from './live';

const KEY = 'barracu:alergenos';
let memory: Allergen[] = [], full = false; // full: el móvil no deja guardar
export const hiddenAllergens = (): Allergen[] => {
  if (full) return memory;
  try { return (JSON.parse(localStorage.getItem(KEY) ?? '[]') as Allergen[]).filter((a) => Object.hasOwn(allergenLabels, a)); } catch { return memory; }
};
const changed = () => dispatchEvent(new Event('barracu:filtro'));
const save = (list: Allergen[]) => {
  memory = list;
  try { localStorage.setItem(KEY, JSON.stringify(list)); full = false; } catch { full = true; }
  changed();
};
/** "gluten, huevo y lácteos" */
export const allergenNames = (list: Allergen[], last = ' y ') => list.map((a) => allergenLabels[a].toLowerCase()).join(', ').replace(/, ([^,]*)$/, `${last}$1`);

export function initFilter() {
  const all = (s: string) => document.querySelectorAll<HTMLElement>(s);
  const boxes = document.querySelectorAll<HTMLInputElement>('[data-filter]');
  // Lo guardado manda siempre; las casillas solo lo reflejan (el navegador puede restaurarlas por su cuenta)
  const sync = () => {
    const off = hiddenAllergens();
    boxes.forEach((b) => (b.checked = off.includes(b.value as Allergen)));
    all('[data-filter-count]').forEach((c) => { c.hidden = !off.length; c.textContent = String(off.length); });
    all('[data-filter-names]').forEach((c) => (c.textContent = allergenNames(off, ' o ')));
    all('[data-filter-on]').forEach((c) => (c.hidden = !off.length));
  };
  addEventListener('barracu:filtro', sync);
  addEventListener('storage', (e) => { if (e.key === KEY) changed(); });
  addEventListener('pageshow', () => { changed(); setTimeout(changed); });
  boxes.forEach((b) => b.addEventListener('change', () => {
    const rest = hiddenAllergens().filter((a) => a !== b.value);
    save(b.checked ? [...rest, b.value as Allergen] : rest);
  }));
  all('[data-filter-clear]').forEach((b) => b.addEventListener('click', (e) => {
    const before = hiddenAllergens();
    if (!before.length) return;
    save([]);
    const back = b.closest('dialog') ? b : document.querySelector<HTMLElement>('.selector [data-open-sheet="hoja-filtro"]');
    back?.focus({ preventScroll: true });
    // Por si ha sido un toque sin querer. Con teclado, el foco va al aviso para llegar a tiempo
    toast('Filtro de alérgenos quitado', 'Deshacer', () => { save(before); back?.focus({ preventScroll: true }); announce('Filtro de alérgenos recuperado'); }, { focus: !e.detail });
  }));
  // Si al filtrar desaparece lo que estabas mirando, te llevamos al aviso que lo explica
  const sheet = document.getElementById('hoja-filtro'), note = document.querySelector<HTMLElement>('[data-filter-note]');
  let looking: HTMLElement | undefined;
  boxes.forEach((b) => b.addEventListener('click', () => { looking ??= [...all('[data-section]')].find((s) => s.getBoundingClientRect().bottom > innerHeight * 0.3); }, { capture: true }));
  sheet?.addEventListener('close', () => {
    if (looking && !looking.getClientRects().length && note?.getClientRects().length) requestAnimationFrame(() => note.scrollIntoView({ block: 'start', behavior: 'instant' }));
    looking = undefined;
  });
  sync();
}
