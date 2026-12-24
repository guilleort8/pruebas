/** "Mi lista": se guarda solo en el dispositivo de cada persona. */
import { allergenLabels, categories, dishOptions, formatPrice, type Dish, type Option } from '../data/menu';
import { hiddenAllergens } from './filter';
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
const total = () => [...items].reduce((s, [k, q]) => s + catalog.get(k)!.price * q, 0);
const count = () => [...items.values()].reduce((a, b) => a + b, 0);

export function setQty(key: string, qty: number) {
  if (qty > 0) items.set(key, qty); else items.delete(key);
  try { localStorage.setItem(KEY, JSON.stringify([...items])); } catch { /* nada */ }
  render();
}
export const getQty = (key: string) => items.get(key) ?? 0;

let timer = 0;
export function toast(text: string, action?: string, run?: () => void, focusAction = false) {
  const box = $('[data-toast]')!, btn = $<HTMLButtonElement>('[data-toast-action]')!;
  const host = document.querySelector('dialog[open]') ?? document.body;
  if (box.parentElement !== host) host.append(box); // por encima del panel abierto
  $('[data-toast-text]')!.textContent = text;
  btn.hidden = !action; btn.textContent = action ?? '';
  const hide = () => { box.classList.add('opacity-0', 'translate-y-3', 'pointer-events-none'); btn.tabIndex = -1; };
  btn.onclick = () => { hide(); run?.(); };
  btn.tabIndex = 0;
  box.classList.remove('opacity-0', 'translate-y-3', 'pointer-events-none');
  clearTimeout(timer);
  const wait = () => { timer = window.setTimeout(() => (document.activeElement === btn ? wait() : hide()), 6000); }; // no se va mientras tenga el foco
  wait();
  if (focusAction) btn.focus();
}

function remove(key: string) {
  const before = getQty(key), order = [...items];
  setQty(key, 0);
  toast(`${catalog.get(key)!.name}: quitado`, 'Deshacer', () => { items = new Map(order); setQty(key, before); focus(key, '[data-less]'); }, true);
}

function row(key: string, qty: number) {
  const e = catalog.get(key)!;
  const li = document.createElement('li');
  li.className = 'relative overflow-hidden border-b border-ink/12';
  li.innerHTML = `<span aria-hidden="true" class="absolute inset-y-0 right-0 flex w-full items-center justify-end bg-tomate pr-5 font-bold text-white">Quitar</span>
    <div class="relative flex touch-pan-y items-center justify-between gap-3 bg-cream py-3">
      <p class="min-w-0 leading-snug"><strong data-n></strong><span class="num block text-[0.9375rem] text-gris" data-p></span><span class="block text-sm font-bold text-tomate" data-w></span></p>
      <div class="flex shrink-0 items-center rounded-lg border-2 border-ink/15 bg-white">
        <button type="button" data-less class="h-11 w-11 text-xl font-bold"></button><span class="num w-6 text-center font-bold" data-q></span><button type="button" data-more class="h-11 w-11 text-xl font-bold">+</button>
      </div>
    </div>`;
  const q = <T extends HTMLElement>(s: string) => li.querySelector<T>(s)!;
  q('[data-n]').textContent = e.name;
  q('[data-p]').textContent = [e.label, qty > 1 ? `${qty} × ${formatPrice(e.price)} = ${formatPrice(qty * e.price)}` : formatPrice(e.price)].filter(Boolean).join(' · ');
  const off = hiddenAllergens(), has = e.dish.allergens.filter((a) => off.includes(a)).map((a) => allergenLabels[a].toLowerCase());
  q('[data-w]').textContent = has.length ? `Lleva ${has.join(', ')}` : off.length && !e.dish.allergens.length ? 'Alérgenos sin confirmar' : '';
  q('[data-q]').textContent = String(qty);
  const less = q('[data-less]'), more = q('[data-more]');
  less.textContent = '−'; less.ariaLabel = qty === 1 ? `Quitar ${e.name}` : `Uno menos de ${e.name}`;
  more.ariaLabel = `Uno más de ${e.name}`;
  less.onclick = () => { if (qty === 1) remove(key); else { setQty(key, qty - 1); focus(key, '[data-less]'); } };
  more.onclick = () => { setQty(key, qty + 1); focus(key, '[data-more]'); };
  li.dataset.key = key;
  const face = li.lastElementChild as HTMLElement;
  onSwipe(face, {
    axis: 'x',
    move: (d) => { face.style.transition = 'none'; face.style.transform = `translateX(${Math.min(0, d)}px)`; },
    end: (d, v) => {
      face.style.transition = 'transform .18s';
      if (d < -110 || (d < -40 && v > 0.6)) { face.style.transform = 'translateX(-100%)'; setTimeout(() => remove(key), 160); }
      else face.style.transform = '';
    },
  });
  return li;
}
const focus = (key: string, sel: string) => document.querySelector<HTMLElement>(`[data-key="${key}"] ${sel}`)?.focus();

function render() {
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
  $('[data-list-foot]')!.hidden = $('[data-list-clear]')!.hidden = n === 0;
  $('[data-list-total]')!.textContent = formatPrice(total());
}

export function initList(openSheet: (id: string) => void) {
  read(); render();
  addEventListener('storage', (e) => { if (e.key === KEY) { read(); render(); } });
  addEventListener('pageshow', (e) => { if (e.persisted) { read(); render(); } });
  document.addEventListener('click', (e) => {
    const less = (e.target as Element).closest<HTMLElement>('[data-sub]');
    if (less) {
      const key = less.dataset.sub!;
      setQty(key, getQty(key) - 1);
      if (!getQty(key)) (less.nextElementSibling as HTMLElement).focus({ preventScroll: true });
      return;
    }
    const b = (e.target as Element).closest<HTMLElement>('[data-add]');
    if (!b) return;
    const entry = catalog.get(b.dataset.add!)!;
    setQty(entry.key, getQty(entry.key) + 1);
    toast(`${entry.name}${entry.label === 'Montadito' ? ' (montadito)' : ''}, apuntado`, 'Ver lista', () => openSheet('hoja-lista'));
  });
  $('[data-list-clear]')!.onclick = () => {
    const before = [...items];
    items.clear(); setQty('', 0);
    toast('Lista vacía', 'Deshacer', () => { items = new Map(before); setQty('', 0); $('[data-list-clear]')!.focus(); }, true);
  };
  addEventListener('barracu:filtro', render);
  $('[data-list-share]')!.onclick = async () => {
    const text = `Mi lista en Barracu:\n${[...items].map(([k, q]) => { const e = catalog.get(k)!; return `${q} × ${e.name}${e.label ? ` (${e.label.toLowerCase()})` : ''}`; }).join('\n')}\nTotal: ${formatPrice(total())}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); toast('Lista copiada'); }
    } catch { /* la persona ha cancelado */ }
  };
}
