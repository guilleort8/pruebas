/** Enseña el menú del día que toca según la fecha de Madrid, sin tener que volver a publicar la web. */
import { openingHours, specialDays } from '../data/business';
import { pickDate } from '../lib/dailyMenu';
import { DAY_KEYS, getZonedParts, isoDate } from '../lib/openingHours';

export function initDaily() {
  const all = [...document.querySelectorAll<HTMLElement>('[data-daily]')], none = document.querySelector<HTMLElement>('[data-daily-none]');
  const example = document.querySelector<HTMLElement>('[data-daily-example]');
  if (!none) return;
  const show = () => {
    const today = isoDate(new Date()), date = pickDate(all.map((m) => m.dataset.daily!), today);
    all.forEach((m) => { m.hidden = m.dataset.daily !== date; m.querySelectorAll<HTMLElement>('[data-daily-next]').forEach((x) => (x.hidden = date === today)); });
    const special = specialDays.find((d) => d.date === today), closed = !(special ? special.hours : openingHours[DAY_KEYS[getZonedParts(new Date()).dayIndex]!]);
    document.querySelectorAll<HTMLElement>('[data-daily-closed]').forEach((x) => (x.hidden = !closed));
    document.querySelectorAll<HTMLElement>('[data-daily-open]').forEach((x) => (x.hidden = closed));
    none.hidden = !!date || !!example;
    if (example) example.hidden = !!date;
    const price = all.find((m) => m.dataset.daily === today)?.dataset.price; // el precio de otro día no es el de hoy
    document.querySelectorAll<HTMLElement>('[data-daily-price]').forEach((p) => { p.dataset.usual ??= p.textContent!; p.textContent = price ?? p.dataset.usual; });
  };
  show();
  setInterval(show, 60_000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) show(); });
}
