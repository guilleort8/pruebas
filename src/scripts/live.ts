/** Avisos para lectores de pantalla y preferencias de movimiento. */
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const smooth = (): ScrollBehavior => (calm() ? 'auto' : 'smooth');

/** Cada panel necesita su propia región: con un panel abierto, el resto de la página no se lee. */
export function initLive() {
  for (const host of [document.body, ...document.querySelectorAll('dialog')]) {
    const p = document.createElement('p');
    p.className = 'sr-only'; p.dataset.live = ''; p.setAttribute('role', 'status');
    host.append(p);
  }
}
let timer = 0;
export function announce(text: string) {
  clearTimeout(timer);
  timer = window.setTimeout(() => {
    const p = (document.querySelector('dialog[open]') ?? document.body).querySelector<HTMLElement>(':scope > [data-live]');
    if (p) { p.textContent = ''; requestAnimationFrame(() => (p.textContent = text)); }
  }, 120);
}
