/** Carta: buscador, filtro de alérgenos, pestañas que siguen el scroll y deslizar entre categorías. */
import { normalize } from '../data/menu';
import { hiddenAllergens, saveHiddenAllergens } from './filter';
import { onSwipe } from './swipe';

/** ¿Se parecen dos palabras? Admite una letra de más, de menos o cambiada ("croqeta"). */
function close(a: string, b: string): boolean {
  if (a.length < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}

export function initMenu() {
  const dishes = [...document.querySelectorAll<HTMLElement>('[data-dish]')];
  if (!dishes.length || !document.querySelector('[data-tabs]')) return;
  const boxes = [...document.querySelectorAll<HTMLInputElement>('[data-filter]')];
  const search = document.querySelector<HTMLInputElement>('[data-search]');
  const sections = [...document.querySelectorAll<HTMLElement>('[data-section]')];
  const tabs = [...document.querySelectorAll<HTMLElement>('[data-tab]')];
  const all = <T extends HTMLElement>(s: string) => document.querySelectorAll<T>(s);
  const one = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
  const names = (off: string[]) => boxes.filter((b) => off.includes(b.value)).map((b) => b.parentElement!.textContent!.trim().toLowerCase()).join(', ');

  /** Lo guardado manda siempre; las casillas solo lo reflejan (el navegador puede restaurarlas por su cuenta). */
  function apply() {
    const off = hiddenAllergens();
    boxes.forEach((b) => (b.checked = off.includes(b.value)));
    const words = normalize(search?.value ?? '').split(/\s+/).filter(Boolean);
    const allowed = (d: HTMLElement) => !off.some((a) => d.dataset.allergens!.split(' ').includes(a));
    let match = (d: HTMLElement) => words.every((w) => d.dataset.text!.includes(w));
    if (words.length && !dishes.some(match)) {
      match = (d) => { const t = d.dataset.text!.match(/[a-z]+/g)!; return words.every((w) => t.some((x) => x.startsWith(w) || close(w, x) || close(w, x.replace(/s$/, '')))); };
    }
    let n = 0, unknown = 0;
    for (const d of dishes) {
      d.hidden = !(allowed(d) && match(d));
      const noData = off.length > 0 && 'unknown' in d.dataset;
      d.classList.toggle('sin-datos', noData);
      if (!d.hidden) { n++; if (noData) unknown++; }
    }
    for (const s of sections) {
      const own = [...s.querySelectorAll<HTMLElement>('[data-dish]')];
      const left = own.filter((d) => !d.hidden).length;
      s.hidden = left === 0;
      const none = !own.some(allowed);
      all(`[data-tab="${s.id}"], [data-goto="${s.id}"]`).forEach((t) => {
        if (none) t.setAttribute('aria-disabled', 'true'); else t.removeAttribute('aria-disabled');
        const count = t.querySelector('[data-count]');
        if (count) count.textContent = String(left);
      });
    }
    const plates = (x: number) => (x === 1 ? '1 plato' : `${x} platos`);
    all('[data-filter-note]').forEach((x) => (x.hidden = !off.length));
    one('[data-filter-names]').textContent = names(off);
    one('[data-filter-unknown]').hidden = unknown === 0;
    one('[data-filter-result]').textContent = unknown ? `Ver ${plates(n - unknown)} y ${unknown} sin confirmar` : `Ver ${plates(n)}`;
    all('[data-filter-count]').forEach((c) => { c.hidden = !off.length; c.textContent = String(off.length); });
    all('[data-search-clear]').forEach((c) => (c.hidden = !words.length));
    one('[data-empty]').hidden = n > 0;
    one('[data-empty] [data-filter-clear]').hidden = !off.length;
    one('[data-empty-text]').textContent = words.length ? `Nada con «${search!.value.trim()}»${off.length ? ` sin ${names(off)}` : ''}.` : `Aquí todo lleva ${names(off)}.`;
    const live = document.querySelector('[data-search-live]');
    if (live) live.textContent = words.length ? plates(n) : '';
  }
  boxes.forEach((b) => b.addEventListener('change', () => {
    const rest = hiddenAllergens().filter((a) => a !== b.value);
    saveHiddenAllergens(b.checked ? [...rest, b.value] : rest);
    apply();
  }));
  all('[data-filter-clear]').forEach((b) => b.addEventListener('click', () => {
    saveHiddenAllergens([]); apply();
    if (!b.closest('dialog')) one('[data-open-sheet="hoja-filtro"]').focus();
  }));
  const clearSearch = () => { if (search) search.value = ''; apply(); };
  all('[data-search-clear]').forEach((b) => b.addEventListener('click', () => { clearSearch(); search!.focus(); }));
  search?.addEventListener('input', apply);
  search?.form?.addEventListener('submit', (e) => { e.preventDefault(); search.blur(); });
  document.querySelector('[data-focus-search]')?.addEventListener('click', () => setTimeout(() => { scrollTo({ top: 0 }); search!.focus({ preventScroll: true }); }));
  if (search && new URLSearchParams(location.search).has('buscar')) search.focus();
  // Ir a una categoría con una búsqueda puesta: se borra la búsqueda para poder verla
  if (sections.length) all('[data-tab], [data-goto]').forEach((t) => t.addEventListener('click', () => { if (search!.value) clearSearch(); }));
  apply();
  addEventListener('pageshow', () => { apply(); setTimeout(apply); });

  // Pestañas que siguen el scroll (solo en /carta)
  if (sections.length) {
    const list = document.querySelector<HTMLElement>('[data-tabs]')!;
    let current = '';
    const mark = () => {
      const visible = sections.filter((s) => !s.hidden);
      const atEnd = innerHeight + scrollY >= document.body.scrollHeight - 4;
      const active = (atEnd ? visible.at(-1) : visible.filter((s) => s.getBoundingClientRect().top < 140).at(-1)) ?? visible[0];
      if (!active || active.id === current) return;
      current = active.id;
      tabs.forEach((t) => {
        if (t.dataset.tab !== current) return t.removeAttribute('aria-current');
        t.setAttribute('aria-current', 'true');
        list.scrollTo({ left: t.offsetLeft - (list.clientWidth - t.offsetWidth) / 2, behavior: 'smooth' });
      });
    };
    let raf = 0;
    addEventListener('scroll', () => { raf ||= requestAnimationFrame(() => { raf = 0; mark(); }); }, { passive: true });
    mark();
  }

  // Deslizar a los lados para cambiar de categoría (páginas de categoría)
  const pager = document.querySelector<HTMLElement>('[data-pager]');
  if (pager) {
    const here = Number(pager.dataset.pager);
    const setDir = (d: string) => { try { sessionStorage.setItem('barracu:dir', d); } catch { /* nada */ } };
    document.querySelectorAll<HTMLElement>('[data-index]').forEach((a) => a.addEventListener('click', () => {
      const i = Number(a.dataset.index);
      if (i !== here) setDir(i > here ? 'siguiente' : 'anterior');
    }));
    const { next, prev } = pager.dataset;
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
          setDir(d < 0 ? 'siguiente' : 'anterior');
          location.href = to;
          return;
        }
        pager.style.transition = 'transform .2s';
        pager.style.transform = '';
      },
    });
    addEventListener('pageshow', (e) => { if (e.persisted) pager.style.transform = ''; });
  }
}
