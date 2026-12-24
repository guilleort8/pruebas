/** Reseñas que van pasando solas, con el dedo, con flechas o con los puntos. Se pueden parar. */
import { announce, calm } from './live';
import { onSwipe } from './swipe';

export function initReviews() {
  const box = document.querySelector<HTMLElement>('[data-resenas]');
  if (!box) return;
  const slides = [...box.querySelectorAll<HTMLElement>('[data-resena]')], dots = [...box.querySelectorAll<HTMLButtonElement>('[data-punto]')];
  if (slides.length < 2) return;
  const stage = box.querySelector<HTMLElement>('[data-pista]')!, pause = box.querySelector<HTMLButtonElement>('[data-pausa]')!;
  let at = 0, playing = !calm(), visible = false, held = false;
  /** Quita lo que haya puesto el dedo: la reseña va sola a su sitio. */
  const free = (s: HTMLElement) => { s.style.transition = s.style.translate = s.style.visibility = s.style.opacity = ''; };
  function show(i: number, by: 'reloj' | 'mano', dragged = false) {
    const next = (i + slides.length) % slides.length, dir = i < at ? -1 : 1;
    if (next === at) return;
    // La que entra se coloca antes en el lado por el que toca
    const enter = slides[next]!;
    if (!dragged) { enter.style.transition = 'none'; enter.removeAttribute('data-sale'); enter.style.setProperty('--dir', String(dir)); void enter.offsetWidth; }
    slides.forEach((s, k) => { s.inert = k !== next; s.toggleAttribute('data-ve', k === next); s.toggleAttribute('data-sale', k === at); s.style.setProperty('--dir', String(dir)); free(s); });
    dots.forEach((d, k) => (k === next ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')));
    at = next;
    if (by === 'mano') { stop(); announce([...slides[at]!.querySelectorAll('blockquote, figcaption')].map((x) => x.textContent!.trim()).join('. ')); }
  }
  function label() { pause.setAttribute('aria-label', playing ? 'Parar las reseñas' : 'Pasar las reseñas solas'); box!.toggleAttribute('data-pasa', playing && visible); box!.toggleAttribute('data-espera', held); }
  function stop() { playing = false; label(); }
  pause.hidden = false;
  slides.forEach((s, k) => (s.inert = k !== 0));
  pause.addEventListener('click', () => { playing = !playing; label(); });
  box.querySelectorAll<HTMLElement>('[data-paso]').forEach((b) => b.addEventListener('click', () => show(at + Number(b.dataset.paso), 'mano')));
  dots.forEach((d, i) => d.addEventListener('click', () => show(i, 'mano')));
  onSwipe(stage, {
    axis: 'x', mouse: true,
    move: (d) => {
      const side = d < 0 ? 1 : -1, near = slides[(at + side + slides.length) % slides.length]!;
      slides.forEach((s) => { if (s !== near && s !== slides[at]) free(s); });
      slides[at]!.style.transition = near.style.transition = 'none';
      slides[at]!.style.translate = `${d}px`;
      // La de al lado viene pegada al dedo
      near.removeAttribute('data-sale'); near.style.setProperty('--dir', String(side));
      near.style.visibility = 'visible'; near.style.opacity = '1'; near.style.translate = `calc(${side * 110}% + ${d}px)`;
    },
    end: (d, v) => {
      void stage.offsetWidth; // la animación sale de donde lo ha dejado el dedo
      if (Math.abs(d) > 80 || (Math.abs(d) > 30 && v > 0.4)) show(at - Math.sign(d), 'mano', true); else slides.forEach(free);
    },
  });
  const hold = (on: boolean) => () => { held = on; label(); };
  stage.addEventListener('pointerenter', hold(true)); stage.addEventListener('pointerleave', hold(false));
  box.addEventListener('focusin', (e) => { held = e.target !== pause && (e.target as Element).matches(':focus-visible'); label(); }); box.addEventListener('focusout', hold(false));
  new IntersectionObserver(([e]) => { visible = e!.isIntersecting; label(); }, { threshold: 0.5 }).observe(box);
  // El punto activo se va llenando; cuando termina, pasa a la siguiente
  box.addEventListener('animationend', (e) => { if (e.animationName === 'llena' && playing) show(at + 1, 'reloj'); });
  label();
}
