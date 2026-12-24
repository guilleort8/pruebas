/** Carta: buscador, filtro de alérgenos, pestañas que siguen el scroll y deslizar entre categorías. */
import { normalize } from '../data/menu';
import { onSwipe } from './swipe';

const KEY = 'barracu:alergenos';
export const hiddenAllergens = (): string[] => {
  try { return JSON.parse(sessionStorage.getItem(KEY) ?? '[]'); } catch { return []; }
};

export function initMenu() {
  const dishes = [...document.querySelectorAll<HTMLElement>('[data-dish]')];
  if (!dishes.length || !document.querySelector('[data-tabs]')) return;
  const boxes = [...document.querySelectorAll<HTMLInputElement>('[data-filter]')];
  const search = document.querySelector<HTMLInputElement>('[data-search]');
  const sections = [...document.querySelectorAll<HTMLElement>('[data-section]')];
  const tabs = [...document.querySelectorAll<HTMLElement>('[data-tab]')];
  const empty = document.querySelector<HTMLElement>('[data-empty]')!;
  const note = document.querySelector<HTMLElement>('[data-filter-note]')!;
  const saved = hiddenAllergens();
  boxes.forEach((b) => (b.checked = saved.includes(b.value)));

  function apply() {
    const off = boxes.filter((b) => b.checked);
    const words = normalize(search?.value ?? '').split(/\s+/).filter(Boolean);
    let n = 0, unknown = 0;
    for (const d of dishes) {
      const all = d.dataset.allergens!.split(' ');
      const show = words.every((w) => d.dataset.text!.includes(w)) && !off.some((b) => all.includes(b.value));
      d.hidden = !show;
      if (show) { n++; if ('unknown' in d.dataset) unknown++; }
      d.classList.toggle('sin-datos', off.length > 0 && 'unknown' in d.dataset);
    }
    for (const s of sections) {
      const any = !!s.querySelector('[data-dish]:not([hidden])');
      s.hidden = !any;
      const tab = tabs.find((t) => t.dataset.tab === s.id);
      if (tab) tab.parentElement!.hidden = !any;
    }
    const names = off.map((b) => b.parentElement!.textContent!.trim().toLowerCase());
    note.hidden = off.length === 0;
    note.querySelector('[data-filter-names]')!.textContent = names.join(', ');
    note.querySelector<HTMLElement>('[data-filter-unknown]')!.hidden = unknown === 0;
    empty.hidden = n > 0;
    document.querySelectorAll<HTMLElement>('[data-filter-count]').forEach((c) => { c.hidden = !off.length; c.textContent = String(off.length); });
    document.querySelector('[data-filter-result]')!.textContent = n === 1 ? 'Ver 1 plato' : `Ver ${n} platos`;
    const live = document.querySelector('[data-search-live]');
    if (live) live.textContent = words.length ? (n === 1 ? '1 plato' : `${n} platos`) : '';
    document.querySelector<HTMLElement>('[data-search-clear]')?.toggleAttribute('hidden', !words.length);
    try { sessionStorage.setItem(KEY, JSON.stringify(off.map((b) => b.value))); } catch { /* nada */ }
  }
  const reset = () => { boxes.forEach((b) => (b.checked = false)); if (search) search.value = ''; apply(); };
  boxes.forEach((b) => b.addEventListener('change', apply));
  document.querySelectorAll('[data-filter-clear]').forEach((b) => b.addEventListener('click', () => { boxes.forEach((x) => (x.checked = false)); apply(); }));
  document.querySelectorAll('[data-reset]').forEach((b) => b.addEventListener('click', reset));
  document.querySelector('[data-search-clear]')?.addEventListener('click', () => { search!.value = ''; apply(); search!.focus(); });
  search?.addEventListener('input', apply);
  search?.form?.addEventListener('submit', (e) => { e.preventDefault(); search.blur(); });
  if (search && new URLSearchParams(location.search).has('buscar')) search.focus();
  apply();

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
