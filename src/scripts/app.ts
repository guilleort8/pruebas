import { openingHours, specialDays } from '../data/business';
import { getOpenStatus, getZonedParts, isoDate, shortStatus } from '../lib/openingHours';
import { initDaily } from './daily';
import { initDeck } from './deck';
import { initFilter } from './filter';
import { initFinder } from './finder';
import { initList } from './list';
import { initLive, smooth } from './live';
import { initMenu } from './menu';
import { initReviews } from './reviews';
import { initScenes } from './scenes';
import { onSwipe } from './swipe';

// ---- Abierto ahora y día de hoy ----
const last = new WeakMap<Element, string>();
/** Solo escribe si cambia: así no se pierde la traducción automática del navegador. */
const put = (el: Element, text: string) => { if (last.get(el) !== text) { last.set(el, text); el.textContent = text; } };
const hour = (h: string) => h.replace(/^0/, '');
function updateStatus() {
  const now = new Date(), s = getOpenStatus(openingHours, now, 'Europe/Madrid', specialDays);
  document.querySelectorAll<HTMLElement>('[data-open-badge]').forEach((b) => {
    put(b.querySelector('[data-open-text]')!, 'short' in b.dataset ? shortStatus(s) : s.label);
    b.querySelector<HTMLElement>('[data-open-dot]')!.style.backgroundColor = s.isOpen ? '#3F9B4B' : '#D2452D';
  });
  const today = isoDate(now), special = specialDays.find((d) => d.date === today), { dayIndex } = getZonedParts(now);
  document.querySelectorAll<HTMLElement>('[data-hours] [data-day]').forEach((r) => {
    const on = r.dataset.day === String(dayIndex), dd = r.querySelector('dd')!;
    r.toggleAttribute('data-today', on);
    r.querySelector<HTMLElement>('[data-today-label]')!.hidden = !on;
    put(dd, on && special ? (special.hours ? `${hour(special.hours.open)} – ${hour(special.hours.close)}` : 'Cerrado') : r.dataset.usual!);
  });
  document.querySelectorAll<HTMLElement>('[data-special]').forEach((r) => (r.hidden = r.dataset.special! < today));
}
updateStatus();
setInterval(updateStatus, 60_000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) updateStatus(); });

// ---- Paneles ----
function openSheet(id: string) {
  document.querySelector<HTMLDialogElement>('dialog[open]')?.close();
  document.querySelector<HTMLDialogElement>(`#${id}`)?.showModal();
  if (inSheet()) return;
  openedAt = scrollY;
  history.scrollRestoration = 'manual'; // al cerrar no debe moverse la página de debajo
  history.pushState({ hoja: true, y: scrollY }, '');
}
// El botón "atrás" del móvil cierra el panel, no la página
const inSheet = () => !!history.state?.hoja, isOpen = () => !!document.querySelector('dialog[open]');
let openedAt = 0, skipped = false, leaving = false, closedAt = -1e4;
addEventListener('popstate', () => {
  if (inSheet()) { if (!isOpen()) { skipped = true; openedAt = history.state.y ?? openedAt; history.back(); } return; } // paso de un panel ya cerrado: se salta
  document.querySelector<HTMLDialogElement>('dialog[open]')?.close();
  if (history.scrollRestoration === 'manual') { history.scrollRestoration = 'auto'; if (skipped) scrollTo({ top: openedAt, behavior: 'instant' }); }
  skipped = false;
});
addEventListener('pageshow', () => { leaving = false; if (inSheet() && !isOpen()) history.back(); });
document.addEventListener('click', (e) => {
  const t = e.target as Element;
  const opener = t.closest<HTMLElement>('[data-open-sheet]');
  if (opener && e.detail && e.timeStamp - closedAt < 400) return e.preventDefault(); // segundo toque de un doble toque al cerrar
  if (opener) { e.preventDefault(); return openSheet(opener.dataset.openSheet!); }
  if (t.closest('[aria-disabled="true"]')) return e.preventDefault();
  if (t.closest('[data-close-sheet]')) { closedAt = e.timeStamp; leaving = !!t.closest('a[data-close-sheet]'); return t.closest<HTMLDialogElement>('dialog')?.close(); }
  if (t.matches('dialog.hoja')) { // toque en el fondo: solo si cae de verdad fuera del panel
    const r = t.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) { closedAt = e.timeStamp; (t as HTMLDialogElement).close(); }
  }
});
document.querySelectorAll<HTMLDialogElement>('dialog.hoja').forEach((d) => {
  onSwipe(d.querySelector<HTMLElement>('[data-sheet-drag]')!, {
    axis: 'y',
    ignore: (e) => innerWidth >= 768 || !!(e.target as Element).closest('button'),
    move: (y) => { d.style.transition = 'none'; d.style.transform = `translateY(${Math.max(0, y)}px)`; },
    end: (y, v) => { d.style.transition = ''; void d.offsetWidth; d.style.transform = ''; if (y > 110 || (y > 30 && v > 0.5)) d.close(); },
  });
  d.addEventListener('close', () => { const t = d.querySelector<HTMLElement>('[data-toast]'); if (t) { t.dataset.toast = ''; document.body.append(t); } if (inSheet() && !isOpen() && !leaving) history.back(); leaving = false; });
});

// ---- Flechas de las listas deslizables ----
document.querySelectorAll<HTMLElement>('[data-rail-for]').forEach((b) => {
  const rail = document.getElementById(b.dataset.railFor!)!;
  b.addEventListener('click', () => rail.scrollBy({ left: Number(b.dataset.step) * rail.clientWidth * 0.8, behavior: smooth() }));
  const sync = () => { (b as HTMLButtonElement).disabled = Number(b.dataset.step) < 0 ? rail.scrollLeft < 8 : rail.scrollLeft + rail.clientWidth > rail.scrollWidth - 8; };
  rail.addEventListener('scroll', sync, { passive: true });
  sync();
});

// ---- Mapa: Google Maps solo se carga al pulsar ----
document.querySelector('[data-map-button]')?.addEventListener('click', (e) => {
  const box = (e.target as Element).closest<HTMLElement>('[data-map]')!;
  const f = document.createElement('iframe');
  f.src = box.dataset.map!; f.title = 'Mapa con la ubicación de Barracu en Fuenlabrada'; f.loading = 'lazy';
  f.className = 'absolute inset-0 h-full w-full border-0';
  box.classList.add('con-mapa');
  box.replaceChildren(f);
  f.focus();
});

initLive();
initFilter();
initList(openSheet);
initFinder();
initMenu();
initDaily();
initDeck();
initReviews();
initScenes();
