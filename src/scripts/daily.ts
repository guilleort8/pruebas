/** Enseña el menú del día que toca según la fecha de Madrid, sin tener que volver a publicar la web. */
import { longDate, pickDate } from '../lib/dailyMenu';
import { isoDate } from '../lib/openingHours';

export function initDaily() {
  const all = [...document.querySelectorAll<HTMLElement>('[data-daily]')], none = document.querySelector<HTMLElement>('[data-daily-none]');
  const example = document.querySelector<HTMLElement>('[data-daily-example]');
  if (!none) return;
  const show = () => {
    const today = isoDate(new Date()), date = pickDate(all.map((m) => m.dataset.daily!), today);
    all.forEach((m) => { m.hidden = m.dataset.daily !== date; m.querySelector<HTMLElement>('[data-daily-next]')!.hidden = date === today; });
    none.hidden = !!date || !!example;
    if (example) { example.hidden = !!date; example.querySelector('[data-daily-today]')!.textContent = longDate(today); }
    const price = all.find((m) => !m.hidden)?.dataset.price;
    if (price) document.querySelectorAll('[data-daily-price]').forEach((p) => (p.textContent = price));
  };
  show();
  setInterval(show, 60_000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) show(); });
}
