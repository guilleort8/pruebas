/** "Mi lista": se guarda solo en el dispositivo de cada persona. */
import { allergenLabels, categories, dishOptions, formatPrice, priceText, type Dish, type Option } from '../data/menu';
import { allergenNames, hiddenAllergens } from './filter';
import { announce } from './live';
import { onSwipe } from './swipe';

export type Entry = Option & { name: string; slug: string; dish: Dish };
export const catalog = new Map<string, Entry>();
for (const c of categories) for (const dish of c.dishes) for (const o of dishOptions(c.slug, dish)) catalog.set(o.key, { ...o, name: dish.name, slug: c.slug, dish });

const KEY = 'barracu:lista';
let items = new Map<string, number>();
const read = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]') as [string, number][];
    items = new Map(raw.filter(([k, q]) => catalog.has(k) && q > 0));
  } catch { /* sin almacenamiento: la lista vive solo en esta página */ }
};
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s);
const total = () => [...items].reduce((s, [k, q]) => s + (catalog.get(k)!.price ?? 0) * q, 0);
const count = () => [...items.values()].reduce((a, b) => a + b, 0);
const someAsk = () => [...items.keys()].some((k) => catalog.get(k)!.price === null);
const fullName = (e: Entry) => `${e.name}${e.label === 'Montadito' ? ' (montadito)' : ''}`;
/** "3 platos, 35,00 €" */
export const summary = () => `${count() === 1 ? '1 plato' : `${count()} platos`}, ${formatPrice(total())}${someAsk() ? ' más lo que está por consultar' : ''}`;

function save() {
  try { localStorage.setItem(KEY, JSON.stringify([...items])); } catch { /* nada */ }
  render();
}
export function setQty(key: string, qty: number) {
  if (qty > 0) items.set(key, qty); else items.delete(key);
  save();
}
export const getQty = (key: string) => items.get(key) ?? 0;

/** "Ojo: lleva gluten" si el plato choca con lo que la persona ha pedido ocultar. */
export function warning(dish: Dish): string {
  const off = hiddenAllergens(), has = dish.allergens.filter((a) => off.includes(a));
  if (has.length) return `Ojo: lleva ${allergenNames(has)}`;
  return off.length && !dish.allergens.length ? 'Ojo: no tenemos el dato de alérgenos' : '';
}

// ---- Aviso flotante ----
let timer = 0;
const hideToast = () => {
  const box = $('[data-toast]')!;
  clearTimeout(timer);
  box.dataset.toast = '';
  document.documentElement.style.removeProperty('--aviso');
};
export function toast(text: string, action?: string, run?: () => void, focusAction = false) {
  const box = $('[data-toast]')!, btn = $<HTMLButtonElement>('[data-toast-action]')!;
  const host = document.querySelector('dialog[open]') ?? document.body;
  if (box.parentElement !== host) host.append(box); // por encima del panel abierto
  $('[data-toast-text]')!.textContent = text;
  btn.hidden = !action; btn.textContent = action ?? '';
  btn.onclick = () => { hideToast(); run?.(); };
  box.dataset.toast = 'on';
  document.documentElement.style.setProperty('--aviso', '5rem'); // que no tape lo que se enfoca con el teclado
  clearTimeout(timer);
  const wait = () => { timer = window.setTimeout(() => (document.activeElement === btn ? wait() : hideToast()), 6000); }; // no se va mientras tenga el foco
  wait();
  announce(text);
  if (focusAction) btn.focus();
}

function remove(key: string) {
  const before = getQty(key), index = [...items.keys()].indexOf(key);
  setQty(key, 0);
  toast(`${fullName(catalog.get(key)!)}: quitado`, 'Deshacer', () => {
    // Vuelve a su sitio sin tocar lo que se haya cambiado después
    const rest = [...items].filter(([k]) => k !== key);
    rest.splice(index, 0, [key, before + getQty(key)]);
    items = new Map(rest); save(); focus(key, '[data-less]');
  }, true);
}
const say = (key: string) => announce(`${fullName(catalog.get(key)!)}: ${getQty(key) || 'quitado'}. Total, ${formatPrice(total())}`);

function row(key: string, qty: number) {
  const e = catalog.get(key)!;
  const li = document.createElement('li');
  li.className = 'relative overflow-hidden border-b border-ink/12';
  li.innerHTML = `<span data-bye aria-hidden="true" class="absolute inset-0 flex items-center justify-end bg-tomate pr-5 font-bold text-white opacity-0">Quitar</span>
    <div class="relative flex touch-pan-y items-center justify-between gap-3 bg-cream py-3">
      <p class="min-w-0 leading-snug"><strong data-n></strong><span class="num block text-[0.9375rem] text-gris" data-p></span><span class="block text-sm text-gris" data-a></span><span class="block text-sm font-bold text-tomate" data-w></span></p>
      <div class="flex shrink-0 items-center rounded-lg border-2 border-ink/15 bg-white">
        <button type="button" data-less class="h-11 w-11 text-xl font-bold"></button><span class="num w-6 text-center font-bold" data-q></span><button type="button" data-more class="h-11 w-11 text-xl font-bold">+</button>
      </div>
    </div>`;
  const q = <T extends HTMLElement>(s: string) => li.querySelector<T>(s)!;
  q('[data-n]').textContent = e.name;
  q('[data-p]').textContent = [e.label, qty > 1 && e.price !== null ? `${qty} × ${formatPrice(e.price)} = ${formatPrice(qty * e.price)}` : priceText(e.price)].filter(Boolean).join(' · ');
  const warn = warning(e.dish);
  q('[data-w]').textContent = warn;
  q('[data-a]').textContent = warn ? '' : e.dish.allergens.length ? `Alérgenos: ${e.dish.allergens.map((a) => allergenLabels[a].toLowerCase()).join(', ')}` : 'Consulta alérgenos con el personal';
  q('[data-q]').textContent = String(qty);
  const less = q('[data-less]'), more = q('[data-more]');
  less.textContent = '−'; less.ariaLabel = qty === 1 ? `Quitar ${fullName(e)}` : `Uno menos de ${fullName(e)}`;
  more.ariaLabel = `Uno más de ${fullName(e)}`;
  less.onclick = () => { if (qty === 1) return remove(key); setQty(key, qty - 1); focus(key, '[data-less]'); say(key); };
  more.onclick = () => { setQty(key, qty + 1); focus(key, '[data-more]'); say(key); };
  li.dataset.key = key;
  const face = li.lastElementChild as HTMLElement;
  onSwipe(face, {
    axis: 'x',
    move: (d) => { q('[data-bye]').style.opacity = '1'; face.style.transition = 'none'; face.style.transform = `translateX(${Math.min(0, d)}px)`; },
    end: (d, v) => {
      face.style.transition = 'transform .18s';
      if (d < -110 || (d < -40 && v > 0.6)) { face.style.transform = 'translateX(-100%)'; setTimeout(() => remove(key), 160); }
      else { face.style.transform = ''; setTimeout(() => (q('[data-bye]').style.opacity = '0'), 180); }
    },
  });
  return li;
}
const focus = (key: string, sel: string) => document.querySelector<HTMLElement>(`[data-key="${key}"] ${sel}`)?.focus();

export function render() {
  const n = count();
  document.querySelectorAll<HTMLElement>('[data-list-count]').forEach((b) => { b.hidden = n === 0; b.textContent = String(n); });
  document.querySelectorAll<HTMLElement>('[data-add]').forEach((b) => {
    const q = getQty(b.dataset.add!);
    b.parentElement!.classList.toggle('puesto', q > 0);
    (b.previousElementSibling as HTMLElement).hidden = q === 0;
    b.querySelector('[data-mas]')!.textContent = q ? String(q) : '+';
    b.ariaLabel = b.dataset.label! + (q ? `. Llevas ${q}` : '');
  });
  $('[data-list-items]')!.replaceChildren(...[...items].map(([k, q]) => row(k, q)));
  $('[data-list-empty]')!.hidden = n > 0;
  $('[data-list-foot]')!.hidden = n === 0;
  $('[data-list-total]')!.textContent = formatPrice(total());
  $('[data-list-ask]')!.hidden = !someAsk();
}

export function initList(openSheet: (id: string) => void) {
  read(); render();
  const again = () => { read(); render(); };
  addEventListener('storage', (e) => { if (e.key === KEY) again(); });
  addEventListener('pageshow', (e) => { if (e.persisted) again(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !document.querySelector('dialog[open]')) again(); });
  addEventListener('barracu:filtro', render);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) hideToast(); });

  let added = { key: '', at: 0 };
  document.addEventListener('click', (e) => {
    const less = (e.target as Element).closest<HTMLElement>('[data-sub]');
    if (less) {
      const key = less.dataset.sub!;
      // El "−" acaba de aparecer bajo el dedo: un doble toque no debe sumar y restar
      if (added.key === key && e.timeStamp - added.at < 500) return;
      setQty(key, getQty(key) - 1);
      hideToast(); say(key);
      if (!getQty(key)) (less.nextElementSibling as HTMLElement).focus({ preventScroll: true });
      return;
    }
    const b = (e.target as Element).closest<HTMLElement>('[data-add]');
    if (!b) return;
    const entry = catalog.get(b.dataset.add!)!;
    if (!getQty(entry.key)) added = { key: entry.key, at: e.timeStamp };
    setQty(entry.key, getQty(entry.key) + 1);
    const warn = warning(entry.dish);
    toast(`${fullName(entry)}, apuntado${warn ? `. ${warn}` : ''}`, 'Ver lista', () => { b.focus({ preventScroll: true }); openSheet('hoja-lista'); });
  });
  $('[data-list-clear]')!.onclick = () => {
    const before = [...items];
    items.clear(); save();
    toast('Lista borrada', 'Deshacer', () => {
      const now = items;
      items = new Map(before);
      now.forEach((q, k) => items.set(k, (items.get(k) ?? 0) + q)); // conserva lo apuntado mientras tanto
      save(); $('[data-list-clear]')!.focus();
    }, true);
  };
}
