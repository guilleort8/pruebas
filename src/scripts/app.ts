import { openingHours, specialDays } from '../data/business';
import { getOpenStatus, getZonedParts, isoDate, shortStatus } from '../lib/openingHours';
import { initDaily } from './daily';
import { initDeck } from './deck';
import { initFilter } from './filter';
import { initFinder } from './finder';
import { initList, releaseToast } from './list';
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
// Al abrir o cerrar un panel cambia lo que hay bajo el dedo: el segundo toque de un doble toque no cuenta
let changedAt = -1e4, tap = { x: -100, y: -100, at: -1e4 };
document.addEventListener('click', (e) => {
  if (!e.detail) return; // teclado
  if (e.timeStamp - tap.at < 30) return; // el mismo toque: una etiqueta también "pulsa" su casilla
  if (e.timeStamp - changedAt < 600 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 48) { e.preventDefault(); e.stopPropagation(); return; }
  tap = { x: e.clientX, y: e.clientY, at: e.timeStamp };
}, true);
function openSheet(id: string) {
  document.querySelector<HTMLDialogElement>('dialog[open]')?.close();
  document.querySelector<HTMLDialogElement>(`#${id}`)?.showModal();
  changedAt = performance.now();
  if (inSheet()) return;
  openedAt = scrollY;
  history.scrollRestoration = 'manual'; // al cerrar no debe moverse la página de debajo
  history.replaceState({ ...history.state, y: scrollY }, ''); // por si desde el panel se va a otra página y luego se vuelve
  history.pushState({ hoja: true, y: scrollY }, '');
}
// El botón "atrás" del móvil cierra el panel, no la página
const inSheet = () => !!history.state?.hoja, isOpen = () => !!document.querySelector('dialog[open]');
let openedAt = 0, skipped = false, leaving = false;
addEventListener('popstate', () => {
  if (isOpen()) tap.x = -100; // cerrado con "atrás", no con un toque
  if (inSheet()) { if (!isOpen()) { skipped = true; openedAt = history.state.y ?? openedAt; history.back(); } return; } // paso de un panel ya cerrado: se salta
  document.querySelector<HTMLDialogElement>('dialog[open]')?.close();
  // Con "#categoría" en la dirección, el navegador salta a ella al volver: se deja donde estaba (si se ha elegido una categoría en el panel no hay `y`: ahí sí se salta)
  if (location.hash && history.state?.y !== undefined && history.scrollRestoration === 'manual') { const y = openedAt; requestAnimationFrame(() => scrollTo({ top: y, behavior: 'instant' })); }
  if (history.scrollRestoration === 'manual') { history.scrollRestoration = 'auto'; if (skipped) scrollTo({ top: openedAt, behavior: 'instant' }); }
  skipped = false;
});
addEventListener('pageshow', () => {
  if (inSheet() || history.scrollRestoration !== 'manual') return;
  history.scrollRestoration = 'auto';
  scrollTo({ top: history.state?.y ?? 0, behavior: 'instant' });
});
addEventListener('pageshow', () => { leaving = false; if (inSheet() && !isOpen()) { skipped = true; openedAt = history.state.y ?? 0; history.back(); } });
document.addEventListener('click', (e) => {
  const t = e.target as Element;
  const opener = t.closest<HTMLElement>('[data-open-sheet]');
  if (opener) { e.preventDefault(); return openSheet(opener.dataset.openSheet!); }
  if (t.closest('[aria-disabled="true"]')) return e.preventDefault();
  if (t.closest('[data-close-sheet]')) {
    const link = t.closest<HTMLAnchorElement>('a[data-close-sheet]'), here = link?.pathname === location.pathname;
    if (link && here && !link.hash) e.preventDefault(); // ya estás en esa página: basta con cerrar
    leaving = !!link && !e.defaultPrevented && !(e.ctrlKey || e.metaKey || e.shiftKey);
    t.closest<HTMLDialogElement>('dialog')?.close();
    // La página nueva ocupa el sitio del panel en el historial: así "atrás" y "adelante" van de página en página
    if (leaving && !here && inSheet()) { e.preventDefault(); location.replace(link!.href); }
    return;
  }
  if (t.matches('dialog.hoja')) { // toque en el fondo: solo si cae de verdad fuera del panel
    const r = t.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) (t as HTMLDialogElement).close();
  }
});
document.querySelectorAll<HTMLDialogElement>('dialog.hoja').forEach((d) => {
  onSwipe(d.querySelector<HTMLElement>('[data-sheet-drag]')!, {
    axis: 'y',
    ignore: (e) => innerWidth >= 768 || !!(e.target as Element).closest('button'),
    move: (y) => { d.style.transition = 'none'; d.style.transform = `translateY(${Math.max(0, y)}px)`; },
    end: (y, v) => { d.style.transition = ''; void d.offsetWidth; d.style.transform = ''; if (y > 110 || (y > 30 && v > 0.5)) d.close(); },
  });
  d.addEventListener('click', () => {}); // Safari antiguo no avisa del toque en el fondo si solo escucha document
  d.addEventListener('close', () => { changedAt = performance.now(); releaseToast(d); if (inSheet() && !isOpen() && !leaving) history.back(); leaving = false; });
});

// ---- Flechas de las listas deslizables ----
document.querySelectorAll<HTMLElement>('[data-rail-for]').forEach((b) => {
  const rail = document.getElementById(b.dataset.railFor!)!;
  b.addEventListener('click', () => rail.scrollBy({ left: Number(b.dataset.step) * rail.clientWidth * 0.8, behavior: smooth() }));
  const sync = () => { const end = Number(b.dataset.step) < 0 ? rail.scrollLeft < 8 : rail.scrollLeft + rail.clientWidth > rail.scrollWidth - 8; if (end) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); /* no "disabled": perdería el foco */ };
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
document.documentElement.dataset.listo = ''; // si no llega aquí, BaseLayout quita los botones que no harían nada
