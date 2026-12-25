/** Panel "¿Qué buscas?": busca en toda la carta desde cualquier categoría, sin cambiar de página. */
import { allergenText, categories, searchText } from '../data/menu';
import { pickHtml } from '../lib/pick';
import { advice, asksAllergens, asksDailyMenu, matcher, priceLimit } from '../lib/search';
import { hiddenAllergens } from './filter';
import { catalog, render, warning, type Entry } from './list';
import { announce } from './live';

export function initFinder() {
  const sheet = document.querySelector<HTMLDialogElement>('#hoja-categorias');
  if (!sheet) return;
  const $ = <T extends HTMLElement>(s: string) => sheet.querySelector<T>(s)!;
  const input = $<HTMLInputElement>('[data-find]'), list = $('[data-find-list]');
  const base = sheet.dataset.base!, plates = JSON.parse(sheet.dataset.plates!) as Record<string, string>;
  const here = sheet.dataset.current;
  const dishes = new Map<string, { text: string; options: Entry[]; cat: string }>();
  for (const e of catalog.values()) {
    const id = e.key.split('/').slice(0, 2).join('/'), c = categories.find((x) => x.slug === e.slug)!;
    if (!dishes.has(id)) dishes.set(id, { text: searchText(c, e.dish), options: [], cat: c.cardName });
    dishes.get(id)!.options.push(e);
  }
  // Al marcar alérgenos, lo buscado ("sin gluten") ya está respondido: fuera, que si no taparía los platos
  const refilter = () => { if (asksAllergens(input.value)) input.value = ''; run(); };
  /** Cuántos platos deja ver el filtro en cada categoría (en las páginas de categoría no está el resto de la carta). */
  function counts(off: string[]) {
    for (const c of here ? categories : []) {
      const left = c.dishes.filter((d) => !d.allergens.some((a) => off.includes(a))).length;
      const a = sheet!.querySelector<HTMLElement>(`[data-goto="${c.slug}"]`)!;
      if (left) a.removeAttribute('aria-disabled'); else a.setAttribute('aria-disabled', 'true');
      a.querySelector('[data-count]')!.textContent = left === 1 ? '1 plato' : `${left} platos`;
    }
  }
  function run() {
    const q = input.value.trim(), off = hiddenAllergens(), tip = advice(q), limit = priceLimit(q);
    counts(off);
    $('[data-find-advice]').hidden = !tip; $('[data-find-advice]').textContent = tip;
    $('[data-find-index]').hidden = !!q;
    $('[data-find-clear]').hidden = !q;
    $('[data-find-menu]').hidden = !asksDailyMenu(q);
    $('[data-find-allergens]').hidden = !asksAllergens(q);
    list.replaceChildren();
    $('[data-find-info]').textContent = '';
    if (!q) return;
    const all = [...dishes], fits = matcher(q, all.map(([, d]) => d.text));
    const found = all.filter(([, d]) => fits(d.text) && (limit === Infinity || Math.min(...d.options.map((o) => o.price ?? Infinity)) <= limit));
    const shown = found.filter(([, d]) => !d.options[0]!.dish.allergens.some((a) => off.includes(a)));
    shown.sort((a, b) => Number(b[1].options[0]!.slug === here) - Number(a[1].options[0]!.slug === here)); // primero, la categoría en la que está
    for (const [id, d] of shown) {
      const e = d.options[0]!, li = document.createElement('li');
      li.className = 'flex flex-wrap items-center gap-x-2.5 gap-y-2 border-b border-ink/12 py-3';
      li.innerHTML = `<img alt="" width="44" height="44" loading="lazy" class="plato w-11 shrink-0"><a data-close-sheet class="min-w-0 flex-1 basis-28 leading-snug"><strong class="block underline decoration-sage decoration-2 underline-offset-4"></strong><span class="text-sm text-gris"></span><span class="block text-sm text-gris"></span><span class="block text-sm font-bold text-tomate"></span></a>
        <div class="${d.options.length > 1 ? 'grid w-full grid-cols-2 gap-2' : ''}">${d.options.map((o) => pickHtml(o, e.name)).join('')}</div>`;
      li.querySelector('img')!.src = plates[id]!;
      const a = li.querySelector('a')!, slug = id.split('/')[1]!;
      a.href = `${here ? `${base}/${e.slug}` : ''}#p-${slug}`;
      a.querySelector('strong')!.textContent = e.name;
      const [cat, has, warn] = a.querySelectorAll('span');
      cat!.textContent = d.cat;
      has!.textContent = allergenText(e.dish); warn!.textContent = warning(e.dish);
      list.append(li);
    }
    render(); // pone las cantidades que ya haya en la lista
    const hidden = found.length - shown.length;
    const hint = asksDailyMenu(q) || asksAllergens(q) || !!tip;
    $('[data-find-index]').hidden = found.length > 0 || hint;
    const info = !found.length ? (hint ? '' : `«${q}» no sale en la carta de la web. Pregúntanos o prueba por categorías:`) : !shown.length ? `Hay ${hidden === 1 ? '1 plato' : `${hidden} platos`} con «${q}», oculto${hidden === 1 ? '' : 's'} por tu filtro.` : `${shown.length === 1 ? '1 plato' : `${shown.length} platos`}${hidden ? `. ${hidden === 1 ? 'Hay 1 más oculto' : `Hay ${hidden} más ocultos`} por tu filtro` : ''}`;
    $('[data-find-info]').textContent = info;
    announce(info || [...sheet!.querySelectorAll<HTMLElement>('[data-find-menu]:not([hidden]), [data-find-allergens]:not([hidden]), [data-find-advice]:not([hidden])')].map((x) => x.textContent!.trim()).join(' '));
  }
  // El teclado del móvil tapa la parte de abajo del panel: se le deja ese hueco
  const view = window.visualViewport;
  const fit = () => { sheet.style.paddingBottom = view && view.scale < 1.01 && sheet.open ? `${Math.max(0, innerHeight - view.height - view.offsetTop)}px` : ''; };
  view?.addEventListener('resize', fit); view?.addEventListener('scroll', fit); sheet.addEventListener('close', fit);
  input.addEventListener('input', run);
  addEventListener('barracu:filtro', refilter);
  $('[data-find-clear]').addEventListener('click', () => { input.value = ''; run(); input.focus(); });
  $('form').addEventListener('submit', (e) => { e.preventDefault(); input.blur(); });
}
