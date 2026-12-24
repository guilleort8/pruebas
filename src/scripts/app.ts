import { openingHours } from '../data/business';
import { getOpenStatus, getZonedParts } from '../lib/openingHours';
import { initDeck } from './deck';
import { initList } from './list';
import { initMenu } from './menu';
import { onSwipe } from './swipe';

// ---- Abierto ahora y día de hoy ----
function updateStatus() {
  const s = getOpenStatus(openingHours);
  const short = s.isOpen ? s.label.replace('Abierto ahora · cierra a', 'Abierto hasta') : 'Cerrado ahora';
  document.querySelectorAll<HTMLElement>('[data-open-badge]').forEach((b) => {
    b.querySelector('[data-open-text]')!.textContent = 'short' in b.dataset ? short : s.label;
    b.querySelector<HTMLElement>('[data-open-dot]')!.style.backgroundColor = s.isOpen ? '#3F9B4B' : '#D2452D';
  });
}
updateStatus();
setInterval(updateStatus, 60_000);
document.querySelectorAll(`[data-hours] [data-day="${getZonedParts(new Date()).dayIndex}"]`).forEach((r) => {
  r.setAttribute('data-today', '');
  r.querySelector('[data-today-label]')!.removeAttribute('hidden');
});

// ---- Paneles ----
function openSheet(id: string) {
  document.querySelector<HTMLDialogElement>('dialog[open]')?.close();
  document.querySelector<HTMLDialogElement>(`#${id}`)?.showModal();
}
document.addEventListener('click', (e) => {
  const t = e.target as Element;
  const opener = t.closest<HTMLElement>('[data-open-sheet]');
  if (opener) return openSheet(opener.dataset.openSheet!);
  if (t.closest('[aria-disabled="true"]')) return e.preventDefault();
  if (t.closest('[data-close-sheet]') || t.matches('dialog.hoja')) t.closest<HTMLDialogElement>('dialog')?.close();
});
document.querySelectorAll<HTMLDialogElement>('dialog.hoja').forEach((d) => {
  onSwipe(d.querySelector<HTMLElement>('[data-sheet-drag]')!, {
    axis: 'y',
    ignore: (e) => innerWidth >= 768 || !!(e.target as Element).closest('button'),
    move: (y) => { d.style.transform = `translateY(${Math.max(0, y)}px)`; },
    end: (y, v) => { d.style.transform = ''; if (y > 110 || (y > 30 && v > 0.5)) d.close(); },
  });
  d.addEventListener('close', () => { const t = d.querySelector('[data-toast]'); if (t) { t.classList.add('opacity-0', 'pointer-events-none'); document.body.append(t); } });
});

// ---- Flechas de las listas deslizables ----
document.querySelectorAll<HTMLElement>('[data-rail-for]').forEach((b) => {
  const rail = document.getElementById(b.dataset.railFor!)!;
  b.addEventListener('click', () => rail.scrollBy({ left: Number(b.dataset.step) * rail.clientWidth * 0.8, behavior: 'smooth' }));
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
  box.classList.add('relative', 'h-96');
  box.replaceChildren(f);
  f.focus();
});

initList(openSheet);
initMenu();
initDeck();
