/** "Mi lista": se guarda solo en el dispositivo de cada persona. */
import { allergenText, categories, dishOptions, formatPrice, lacksData, optionName, priceText, type Dish, type Option } from '../data/menu';
import { allergenNames, hiddenAllergens } from './filter';
import { announce, calm } from './live';
import { onSwipe } from './swipe';

export type Entry = Option & { name: string; slug: string; dish: Dish };
export const catalog = new Map<string, Entry>();
for (const c of categories) for (const dish of c.dishes) for (const o of dishOptions(c.slug, dish)) catalog.set(o.key, { ...o, name: dish.name, slug: c.slug, dish });

const KEY = 'barracu:lista';
let items = new Map<string, number>();
let full = false; // el móvil no deja guardar: manda lo que hay en la página
const read = () => {
  if (full) return;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]') as [string, number][];
    items = new Map(raw.filter(([k, q]) => typeof catalog.get(k)?.price === 'number' && Number.isInteger(q) && q > 0 && q < 100));
  } catch { /* sin almacenamiento: la lista vive solo en esta página */ }
};
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s);
const total = () => [...items].reduce((s, [k, q]) => s + (catalog.get(k)!.price ?? 0) * q, 0);
const count = () => [...items.values()].reduce((a, b) => a + b, 0);
const fullName = (e: Entry) => optionName(e.name, e.label);
/** "3 platos, 35,00 €" */
export const summary = () => `${count() === 1 ? '1 plato' : `${count()} platos`}, ${formatPrice(total())}`;

function save() {
  try { localStorage.setItem(KEY, JSON.stringify([...items])); full = false; } catch { full = true; }
  render();
}
export function setQty(key: string, qty: number) {
  if (qty > 0) items.set(key, Math.min(qty, 99)); else items.delete(key);
  save();
}
export const getQty = (key: string) => items.get(key) ?? 0;

/** "Ojo: lleva gluten" si el plato choca con lo que la persona ha pedido ocultar. */
export function warning(dish: Dish): string {
  const off = hiddenAllergens(), has = dish.allergens.filter((a) => off.includes(a));
  if (has.length) return `Ojo: lleva ${allergenNames(has)}`;
  if (!off.length || !lacksData(dish)) return '';
  return dish.noData ? `Ojo: sin datos de alérgenos ${dish.noData}` : 'Ojo: no tenemos el dato de alérgenos';
}

// ---- Aviso flotante ----
let timer = 0, startTimer = () => {}, leaving: Animation | undefined;
let back: HTMLElement | undefined; // botón al que vuelve el foco
const hideToast = () => {
  const box = $('[data-toast]')!;
  clearTimeout(timer);
  leaving?.cancel(); leaving = undefined;
  box.style.transform = box.style.transition = '';
  box.dataset.toast = '';
  document.documentElement.style.removeProperty('--aviso');
};
/** `say`: lo que oye quien usa lector de pantalla, si es distinto de lo que se ve. */
export function toast(text: string, action?: string, run?: () => void, { focus: focusAction = false, say: spoken = text, ms = 6000 } = {}) {
  const box = $('[data-toast]')!, btn = $<HTMLButtonElement>('[data-toast-action]')!;
  const host = document.querySelector('dialog[open]') ?? document.body;
  leaving?.cancel(); leaving = undefined;
  box.style.transform = box.style.transition = '';
  if (box.parentElement !== host) host.append(box); // por encima del panel abierto
  $('[data-toast-text]')!.textContent = text.replace(/ €/g, '\u00a0€');
  btn.hidden = !action; btn.textContent = action ?? '';
  const born = performance.now();
  btn.onclick = (e) => { if (e.detail && performance.now() - born < 500) return; hideToast(); run?.(); }; // un doble toque en lo de antes no cuenta
  if (focusAction) box.style.transition = 'none'; // mientras aparece poco a poco no puede recibir el foco
  box.dataset.toast = 'on';
  document.documentElement.style.setProperty('--aviso', '5rem'); // que no tape lo que se enfoca con el teclado
  clearTimeout(timer); startTimer = () => {};
  if (ms === Infinity) { announce(spoken); if (focusAction) btn.focus(); return; } // se queda hasta que se cierre el panel
  const wait = startTimer = () => { clearTimeout(timer); timer = window.setTimeout(() => (document.activeElement === btn ? wait() : hideToast()), ms); }; // no se va mientras tenga el foco
  wait();
  announce(spoken);
  if (focusAction) btn.focus();
}

/** Al cerrar un panel, "Deshacer" sigue un rato en la página; los demás avisos se van. */
export function releaseToast(sheet: HTMLElement) {
  const box = sheet.querySelector<HTMLElement>('[data-toast]');
  if (!box) return;
  document.body.append(box);
  if (box.dataset.toast !== 'on' || $('[data-toast-action]')!.textContent !== 'Deshacer') return hideToast();
  startTimer = () => { clearTimeout(timer); timer = window.setTimeout(hideToast, 10_000); };
  startTimer();
}

/** El aviso se quita deslizándolo hacia abajo. Sin el gesto, se va solo o con Escape. */
function initToastSwipe() {
  const box = $('[data-toast]')!;
  onSwipe(box, {
    axis: 'y',
    move: (d) => { clearTimeout(timer); box.style.transition = 'none'; box.style.transform = `translateY(${d > 0 ? d : d / 6}px)`; },
    end: (d, v) => {
      if (box.dataset.toast !== 'on') return;
      const from = getComputedStyle(box).transform, out = d > 28 || (d > 12 && v > 0.3);
      box.style.transform = '';
      if (!out) { startTimer(); if (!calm()) box.animate({ transform: [from, 'none'] }, { duration: 180, easing: 'ease-out' }); box.style.transition = ''; return; }
      if (box.contains(document.activeElement)) (box.closest('dialog')?.querySelector<HTMLElement>('button[data-close-sheet]') ?? back)?.focus({ preventScroll: true });
      if (calm()) return hideToast();
      const bye = leaving = box.animate([{ transform: from }, { transform: `translateY(${d + 70}px)`, opacity: 0 }], { duration: 160, easing: 'ease-out', fill: 'forwards' });
      bye.onfinish = () => { if (leaving !== bye) return; box.style.transition = 'none'; box.dataset.toast = ''; void box.offsetWidth; hideToast(); };
    },
  });
}

let removed = 0;
function remove(key: string) {
  removed = performance.now();
  const before = getQty(key), index = [...items.keys()].indexOf(key);
  setQty(key, 0);
  toast(`Quitado: ${fullName(catalog.get(key)!)}`, 'Deshacer', () => {
    // Vuelve a su sitio sin tocar lo que se haya cambiado después
    const rest = [...items].filter(([k]) => k !== key);
    rest.splice(index, 0, [key, before + getQty(key)]);
    items = new Map(rest); save(); refocus(() => focus(key, '[data-less]')); recovered();
  }, { focus: true, say: gone(key) });
}
const gone = (key: string) => `${getQty(key) ? `${getQty(key)} de` : 'Quitado:'} ${fullName(catalog.get(key)!)}. Total, ${formatPrice(total())}`;
const say = (key: string) => announce(gone(key));
const recovered = () => announce(`Recuperado. Total, ${formatPrice(total())}`);

const hard = (n: number) => formatPrice(n).replace(' ', '\u00a0'); // el € no se queda solo en otra línea
function row(key: string, qty: number) {
  const e = catalog.get(key)!;
  const li = document.createElement('li');
  li.className = 'relative overflow-hidden border-b border-ink/12';
  li.innerHTML = `<span data-bye aria-hidden="true" class="absolute inset-0 flex items-center justify-end bg-tomate pr-5 font-bold text-white opacity-0">Quitar</span>
    <div class="relative flex touch-pan-y flex-wrap items-center justify-between gap-x-3 gap-y-1 bg-cream py-2">
      <p class="min-w-0 flex-1 basis-32 leading-snug"><strong data-n translate="no"></strong><span class="num block" data-p></span><span class="block text-sm font-bold" data-c></span><span class="block text-sm text-gris" data-a></span><span class="block text-sm font-bold text-tomate" data-w></span></p>
      <div class="flex shrink-0 items-center rounded-lg border-2 border-ink/15 bg-white">
        <button type="button" data-less class="h-11 w-11 text-xl font-bold"></button><span class="num w-7 text-center text-xl font-bold" data-q></span><button type="button" data-more class="h-11 w-11 text-xl font-bold">+</button>
      </div>
    </div>`;
  const q = <T extends HTMLElement>(s: string) => li.querySelector<T>(s)!;
  q('[data-n]').textContent = fullName(e);
  q('[data-c]').textContent = (e.dish.description ?? '').match(/^A elegir con (.+)\.$/)?.[1]?.replace(/^/, 'Al pedir, elige: ') ?? '';
  q('[data-p]').textContent = qty > 1 && e.price !== null ? `${qty} × ${hard(e.price)} = ${hard(qty * e.price)}` : priceText(e.price);
  const warn = warning(e.dish);
  q('[data-w]').textContent = warn;
  q('[data-a]').textContent = allergenText(e.dish);
  q('[data-q]').textContent = String(qty);
  const less = q('[data-less]'), more = q('[data-more]');
  less.textContent = '−'; less.ariaLabel = qty === 1 ? `Quitar ${fullName(e)}` : `Uno menos de ${fullName(e)}`;
  more.ariaLabel = `Uno más de ${fullName(e)}`;
  less.onclick = (ev) => { if (ev.detail && performance.now() - removed < 500) return; if (qty === 1) return remove(key); setQty(key, qty - 1); focus(key, '[data-less]'); say(key); };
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
/** Con la lista ya cerrada, el foco vuelve al botón «Mi lista». */
const refocus = (inside: () => void) => ($('#hoja-lista[open]') ? inside() : [...document.querySelectorAll<HTMLElement>('[data-open-sheet="hoja-lista"]')].find((b) => b.getClientRects().length)?.focus({ preventScroll: true }));
const focus = (key: string, sel: string) => document.querySelector<HTMLElement>(`[data-key="${key}"] ${sel}`)?.focus();

export function render() {
  const n = count();
  document.querySelectorAll<HTMLElement>('[data-list-count]').forEach((b) => { b.hidden = n === 0; b.textContent = String(n); });
  document.querySelectorAll<HTMLElement>('[data-add]').forEach((b) => {
    const q = getQty(b.dataset.add!);
    (b as HTMLButtonElement).disabled = false; // sin JavaScript no hacen nada: salen apagados
    b.parentElement!.classList.toggle('puesto', q > 0);
    (b.previousElementSibling as HTMLElement).hidden = q === 0;
    b.querySelector('[data-mas]')!.textContent = q ? String(q) : '+';
    b.ariaLabel = b.dataset.label! + (q ? `. Llevas ${q}` : '');
  });
  // Solo se rehacen las filas que cambian: así se puede ir quitando una mientras sale la anterior
  const ul = $('[data-list-items]')!, mark = (k: string, q: number) => `${k}|${q}|${warning(catalog.get(k)!.dish)}`;
  const want = [...items].map(([k, q]) => mark(k, q)), old = new Map(([...ul.children] as HTMLElement[]).map((li) => [li.dataset.sig!, li]));
  old.forEach((li, sig) => { if (!want.includes(sig)) li.remove(); });
  [...items].forEach(([k, q], i) => {
    const li = old.get(want[i]!) ?? row(k, q);
    li.dataset.sig = want[i]!;
    if (ul.children[i] !== li) ul.insertBefore(li, ul.children[i] ?? null);
  });
  $('[data-list-n]')!.textContent = n === 1 ? '1 plato' : `${n} platos`;
  $('[data-list-extra]')!.hidden = ![...items.keys()].some((k) => k.startsWith('bocadillos/'));
  $('[data-list-empty]')!.hidden = n > 0;
  document.querySelectorAll<HTMLElement>('[data-list-some]').forEach((x) => (x.hidden = n === 0));
  $('[data-list-total]')!.textContent = formatPrice(total());
  // Con alérgenos ocultos, los platos de la casa avisan también en la portada
  document.querySelectorAll<HTMLElement>('[data-ojo]').forEach((x) => { x.textContent = warning(catalog.get(x.dataset.ojo!)!.dish); x.hidden = !x.textContent; });
}

export function initList(openSheet: (id: string) => void) {
  read(); render(); initToastSwipe();
  const again = () => { read(); render(); };
  addEventListener('storage', (e) => { if (e.key === KEY) again(); });
  addEventListener('pageshow', (e) => { if (e.persisted) { hideToast(); again(); } }); // el aviso de antes tendría un total viejo
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !document.querySelector('dialog[open]')) again(); });
  addEventListener('barracu:filtro', render);

  let added = { key: '', at: -1e4 }, dropped = { key: '', at: -1e4 };
  document.addEventListener('keydown', (e) => { if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return; if (document.activeElement === $('[data-toast-action]')) back?.focus({ preventScroll: true }); hideToast(); });
  document.addEventListener('click', (e) => {
    const less = (e.target as Element).closest<HTMLElement>('[data-sub]');
    if (less) {
      const key = less.dataset.sub!;
      // El "−" acaba de aparecer bajo el dedo: un doble toque no debe sumar y restar
      if (added.key === key && e.timeStamp - added.at < 1200) return;
      setQty(key, getQty(key) - 1);
      hideToast();
      if (getQty(key)) say(key);
      else {
        dropped = { key, at: e.timeStamp };
        const add = less.nextElementSibling as HTMLElement;
        add.focus({ preventScroll: true });
        back = add;
        toast(`Quitado: ${fullName(catalog.get(key)!)}`, 'Deshacer', () => { setQty(key, getQty(key) + 1); add.focus({ preventScroll: true }); recovered(); }, { say: gone(key) });
      }
      return;
    }
    const b = (e.target as Element).closest<HTMLElement>('[data-add]');
    if (!b) return;
    const entry = catalog.get(b.dataset.add!)!;
    if (e.detail && dropped.key === entry.key && e.timeStamp - dropped.at < 600) return; // doble toque al quitarlo
    if (!getQty(entry.key)) added = { key: entry.key, at: e.timeStamp };
    setQty(entry.key, getQty(entry.key) + 1);
    if (!calm()) b.querySelector('[data-mas]')!.animate({ transform: ['scale(1.5)', 'none'] }, { duration: 250, easing: 'ease-out' });
    const warn = warning(entry.dish);
    back = b;
    toast(`Apuntado: ${fullName(entry)}${warn ? `. ${warn}` : ` · ${summary()}`}`, 'Ver lista', () => { b.focus({ preventScroll: true }); openSheet('hoja-lista'); }, { ms: warn ? 6000 : 4000 });
  });
  $('[data-list-clear]')!.onclick = () => {
    const before = [...items];
    items.clear(); save();
    toast('Lista borrada', 'Deshacer', () => {
      const now = items;
      items = new Map(before);
      now.forEach((q, k) => items.set(k, (items.get(k) ?? 0) + q)); // conserva lo apuntado mientras tanto
      save(); refocus(() => $('[data-list-clear]')!.focus()); recovered();
    }, { focus: true, ms: Infinity });
  };
}
