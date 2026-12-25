/** Carta: buscador, filtro de alérgenos, pestañas que siguen el scroll, orden por precio y deslizar entre categorías. */
import { advice, asksAllergens, asksDailyMenu, matcher, priceLimit } from '../lib/search';
import { hiddenAllergens, allergenNames } from './filter';
import { announce, calm, smooth } from './live';
import { onSwipe } from './swipe';

export function initMenu() {
  const dishes = [...document.querySelectorAll<HTMLElement>('li[data-dish]')];
  const list = document.querySelector<HTMLElement>('[data-tabs]');
  if (!dishes.length || !list) return;
  const search = document.querySelector<HTMLInputElement>('[data-search]');
  const sections = [...document.querySelectorAll<HTMLElement>('[data-section]')];
  const tabs = [...document.querySelectorAll<HTMLElement>('[data-tab]')];
  const all = <T extends HTMLElement>(s: string) => document.querySelectorAll<T>(s);
  const one = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
  const plates = (x: number) => (x === 1 ? '1 plato' : `${x} platos`);

  /** "3 platos y 2 sin datos" */
  const tally = (n: number, unknown: number) => (!unknown ? plates(n) : n > unknown ? `${plates(n - unknown)} y ${unknown} sin datos` : `${plates(unknown)} sin datos`);

  // Buscando, primero lo que se llama justo así o empieza igual; al borrar, todo vuelve al orden de la carta
  const plain = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const title = new Map(dishes.map((d) => [d, plain(d.querySelector('h2, h3')!.textContent!)]));
  const end = sections.at(-1)?.nextSibling ?? null;
  let sorted = false;
  function order(q: string) {
    if (!sections.length || (!q && !sorted)) return;
    sorted = !!q;
    const rank = (d: HTMLElement) => { const t = title.get(d)!; return !q ? 0 : t === plain(q) ? 0 : t.startsWith(plain(q)) ? 1 : 2; };
    const best = (s: HTMLElement) => Math.min(3, ...dishes.filter((d) => !d.hidden && d.dataset.home === s.id).map(rank));
    for (const s of sections) s.querySelector('.lista')!.append(...dishes.filter((d) => d.dataset.home === s.id).sort((a, b) => rank(a) - rank(b)));
    [...sections].sort((a, b) => best(a) - best(b)).forEach((s) => s.parentElement!.insertBefore(s, end));
  }
  dishes.forEach((d) => { d.dataset.home = d.closest('[data-section]')?.id ?? ''; });

  function apply() {
    const off = hiddenAllergens(), q = search?.value.trim() ?? '', tip = advice(q), limit = priceLimit(q);
    const allowed = (d: HTMLElement) => !off.some((a) => d.dataset.allergens!.split(' ').includes(a));
    const text = matcher(q, dishes.map((d) => d.dataset.text!)), fits = (d: HTMLElement) => text(d.dataset.text!) && (limit === Infinity || Number(d.dataset.price) <= limit);
    let n = 0, unknown = 0, masked = 0;
    for (const d of dishes) {
      d.hidden = !(allowed(d) && fits(d));
      if (q && d.hidden && fits(d)) masked++;
      const noData = off.length > 0 && 'unknown' in d.dataset;
      d.classList.toggle('sin-datos', noData);
      if (!d.hidden) { n++; if (noData) unknown++; }
    }
    order(q);
    document.getElementById('filtro-previo')?.remove(); // ya no hace falta el filtro provisional del <head>
    for (const s of sections) {
      const own = [...s.querySelectorAll<HTMLElement>('[data-dish]')];
      const left = own.filter((d) => !d.hidden).length;
      s.hidden = left === 0;
      const none = !own.some(allowed);
      all(`[data-tab="${s.id}"], [data-goto="${s.id}"]`).forEach((t) => {
        if (none) t.setAttribute('aria-disabled', 'true'); else t.removeAttribute('aria-disabled');
        const c = t.querySelector('[data-count]');
        if (c) c.textContent = 'words' in (c as HTMLElement).dataset ? plates(own.filter(allowed).length) : String(left);
      });
    }
    document.documentElement.classList.toggle('buscando', !!q);
    one('[data-filter-masked]').textContent = masked && n ? `${masked === 1 ? 'Hay 1 plato más' : `Hay ${masked} platos más`} con «${q}», oculto${masked === 1 ? '' : 's'} por tu filtro.` : '';
    one('[data-filter-unknown]').hidden = unknown === 0;
    one('[data-filter-result]').textContent = `Ver ${tally(n, unknown)}`;
    all('[data-portadilla]').forEach((c) => (c.hidden = !!q));
    all('[data-search-clear]').forEach((c) => (c.hidden = !q));
    all('[data-hint-menu]').forEach((c) => (c.hidden = !asksDailyMenu(q)));
    all('[data-hint-allergens]').forEach((c) => (c.hidden = !asksAllergens(q)));
    all('[data-hint-advice]').forEach((c) => { c.hidden = !tip; c.textContent = tip; });
    all('[data-con-platos]').forEach((c) => (c.hidden = n === 0));
    one('[data-empty]').hidden = n > 0 || asksDailyMenu(q) || asksAllergens(q) || !!tip;
    one('[data-empty] [data-filter-clear]').hidden = !(off.length && (!q || masked));
    one('[data-empty-text]').textContent = q ? (masked ? `Lo que hay con «${q}» declara ${allergenNames(off, ' o ')}: está oculto por tu filtro.` : `«${q}» no sale en la carta de la web. Pregúntanos.`) : `Con ese filtro no queda ningún plato a la vista: todos declaran ${allergenNames(off, ' o ')}.`;
    const live = document.querySelector('[data-search-count]');
    if (live) live.textContent = q ? plates(n) : '';
    mark();
    return tally(n, unknown);
  }
  let starting = true;
  addEventListener('barracu:filtro', () => { if (search && asksAllergens(search.value)) search.value = ''; /* ya respondido: si no, taparía los platos */ const text = apply(); if (!starting && document.querySelector('#hoja-filtro[open]')) announce(text); starting = false; });

  // ---- Buscador de la página de la carta: al borrar, vuelve a donde estaba ----
  let before = 0;
  const clearSearch = () => { if (search) search.value = ''; apply(); };
  search?.addEventListener('focus', () => { if (!search.value) before = scrollY; });
  all('[data-search-clear]').forEach((b) => b.addEventListener('click', () => { clearSearch(); search!.focus({ preventScroll: true }); if (before > 200) scrollTo({ top: before }); }));
  search?.addEventListener('input', () => {
    const starts = !document.documentElement.classList.contains('buscando');
    const n = apply();
    announce([...all('[data-hint-menu]:not([hidden]), [data-hint-allergens]:not([hidden]), [data-hint-advice]:not([hidden])')].map((x) => x.textContent!.trim()).join(' ') || n);
    // Al empezar a buscar, el buscador sube arriba: los platos quedan a la vista por encima del teclado
    if (starts && search.value.trim() && innerWidth < 1024) scrollTo({ top: search.getBoundingClientRect().top + scrollY - 8, behavior: 'instant' });
  });
  search?.form?.addEventListener('submit', (e) => { e.preventDefault(); search.blur(); });
  // Ir a una categoría o a un plato con una búsqueda puesta: se borra la búsqueda para poder verlo
  if (sections.length) document.addEventListener('click', (e) => { if ((e.target as Element).closest('a[href^="#"]') && search!.value) clearSearch(); }, true);

  // ---- Más baratos primero ----
  document.querySelector('[data-sort]')?.addEventListener('click', (e) => {
    const b = e.currentTarget as HTMLElement, on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(on));
    const sorted = on ? [...dishes].sort((x, y) => Number(x.dataset.price) - Number(y.dataset.price)) : dishes;
    dishes[0]!.parentElement!.append(...sorted);
    announce(on ? 'Ordenados del más barato al más caro' : 'En el orden de la carta');
  });

  // ---- Pestañas que siguen el scroll (solo en /carta) ----
  let current = '';
  const first = document.querySelector('[data-portadilla]');
  function mark() {
    if (!sections.length) return;
    const visible = (sorted ? [...document.querySelectorAll<HTMLElement>('[data-section]')] : sections).filter((s) => !s.hidden);
    const atEnd = innerHeight + scrollY >= document.body.scrollHeight - 4;
    const active = (atEnd ? visible.at(-1) : visible.filter((s) => s.getBoundingClientRect().top < 140).at(-1)) ?? (first?.getClientRects().length ? undefined : visible[0]); // viendo el índice con fotos aún no se está en ninguna
    if ((active?.id ?? '') === current) return;
    current = active?.id ?? '';
    if (!current) list!.scrollTo({ left: 0, behavior: smooth() });
    tabs.forEach((t) => {
      if (t.dataset.tab !== current) return t.removeAttribute('aria-current');
      t.setAttribute('aria-current', 'true');
      list!.scrollTo({ left: Math.min(t.offsetLeft - 8, t.offsetLeft - (list!.clientWidth - t.offsetWidth) / 2), behavior: smooth() });
    });
  }
  list.addEventListener('focusin', (e) => { const t = e.target as HTMLElement; if (t.matches(':focus-visible')) list.scrollTo({ left: t.offsetLeft - (list.clientWidth - t.offsetWidth) / 2, behavior: 'instant' }); });
  let raf = 0;
  addEventListener('scroll', () => { raf ||= requestAnimationFrame(() => { raf = 0; mark(); }); }, { passive: true });
  apply();

  // ---- Deslizar a los lados para cambiar de categoría (páginas de categoría) ----
  const pager = document.querySelector<HTMLElement>('[data-pager]');
  if (!pager) return;
  const here = Number(pager.dataset.pager);
  const setDir = (d: string) => { try { sessionStorage.setItem('barracu:dir', d); } catch { /* nada */ } };
  document.querySelectorAll<HTMLElement>('[data-index]').forEach((a) => a.addEventListener('click', () => {
    const i = Number(a.dataset.index);
    if (i !== here) setDir(i > here ? 'siguiente' : 'anterior');
  }));
  const { next, prev, nextName, prevName } = pager.dataset;
  // Las categorías de al lado se adelantan cuando esta ya está entera
  const ahead = () => [prev, next].forEach((href) => { if (href) document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', href })); });
  if (document.readyState === 'complete') ahead(); else addEventListener('load', ahead);
  const sign = document.createElement('p'); // con mala conexión, dice a dónde va mientras carga
  sign.className = 'destino'; sign.setAttribute('aria-hidden', 'true');
  pager.after(sign);
  const reset = () => { sign.classList.remove('visible'); pager.style.transition = ''; pager.style.transform = ''; };
  onSwipe(pager, {
    axis: 'x',
    ignore: (e) => e.clientX < 24 || e.clientX > innerWidth - 24, // bordes: gesto "atrás" del móvil
    move: (d) => {
      const can = d < 0 ? next : prev;
      pager.style.transition = 'none';
      pager.style.transform = `translateX(${can ? d : d / 5}px)`;
    },
    end: (d, v) => {
      const to = d < 0 ? next : prev;
      if (to && (Math.abs(d) > innerWidth * 0.28 || (Math.abs(d) > 40 && v > 0.45))) {
        setDir(`${d < 0 ? 'siguiente' : 'anterior'} deslizado`);
        pager.style.transition = 'transform .15s ease-out';
        pager.style.transform = `translateX(${d < 0 ? -105 : 105}%)`;
        sign.textContent = (d < 0 ? nextName : prevName)!;
        sign.classList.add('visible');
        setTimeout(() => { location.href = to; }, calm() ? 0 : 140);
        setTimeout(reset, 8000); // si no llega a cargar, vuelve a su sitio
        return;
      }
      pager.style.transition = 'transform .2s';
      pager.style.transform = '';
    },
  });
  addEventListener('pageshow', (e) => { if (e.persisted) reset(); });
}
