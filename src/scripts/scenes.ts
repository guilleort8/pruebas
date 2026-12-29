/** Portada: nada se queda fijo; las escenas avanzan mientras la página pasa. Sus piezas reciben `--p` (0 a 1) y el CSS hace el resto.
    `--p` persigue al dedo con un muelle y al parar se posa sin tirones. */
import { calm } from './live';

const clamp = (v: number) => Math.max(0, Math.min(1, v));

export function initScenes() {
  const root = document.documentElement, moves = matchMedia('(prefers-reduced-motion: no-preference)');
  const bar = document.querySelector<HTMLElement>('.barra-movil');

  // ---- Avance de cada escena ----
  const progress: Record<string, (el: HTMLElement) => number> = {
    /** Los platos de la bienvenida se apartan mientras la bienvenida se va. */
    bienvenida: (el) => (scrollY - Math.max(0, el.offsetHeight + el.offsetTop - innerHeight)) / (innerHeight * 0.75),
    /** La hamburguesa empieza cuando asoma el pan de abajo y termina justo cuando se ve el final de la sección (se adelanta un dedo, para llegar a tiempo aunque se baje deprisa). */
    burger: (el) => {
      const view = innerHeight - (bar?.offsetHeight ?? 0), r = el.getBoundingClientRect(), art = el.querySelector<HTMLElement>('.burger')!;
      const left = r.bottom + Math.max(0, view - 64 - r.height) * 0.9 - view; // si la sección es más baja que la pantalla, termina ya centrada
      return 1 - (left - 100) / Math.max(view * 0.4, r.height - art.offsetTop - art.offsetHeight + view * 0.14);
    },
  };
  const scenes = [...document.querySelectorAll<HTMLElement>('[data-escena]')].map((el) => ({ el, parts: [...el.querySelectorAll<HTMLElement>('.plato, .burger, .capa, .palabra')], to: progress[el.dataset.escena!]!, last: -1, x: -1, v: 0 }));

  // ---- Índice de la portada: marca por dónde va ----
  const index = document.querySelector<HTMLElement>('[data-indice]');
  const tabs = [...(index?.querySelectorAll<HTMLAnchorElement>('a[href^="#"]') ?? [])].map((a) => ({ a, to: document.querySelector<HTMLElement>(a.hash)! })).filter((t) => t.to);
  let current: HTMLAnchorElement | undefined;
  function mark() {
    const end = innerHeight + scrollY >= document.body.scrollHeight - 4;
    const on = end ? tabs.at(-1) : tabs.filter((t) => t.to.getBoundingClientRect().top < innerHeight * 0.4).at(-1);
    index!.style.visibility = index!.parentElement!.getBoundingClientRect().bottom < index!.offsetHeight ? 'hidden' : ''; // al llegar al pie, fuera entera
    if (on?.a === current) return;
    current?.removeAttribute('aria-current');
    current = on?.a;
    current?.setAttribute('aria-current', 'true');
    if (!index!.querySelector(':focus-visible')) index!.scrollTo({ left: current ? current.offsetLeft - (index!.clientWidth - current.offsetWidth) / 2 : 0, behavior: calm() ? 'auto' : 'smooth' });
  }

  // ---- Categorías: se pasan de lado ----
  const wheel = document.querySelector<HTMLElement>('[data-rueda]');
  if (wheel) {
    const items = [...wheel.querySelectorAll<HTMLElement>('[data-item]')], box = wheel.parentElement!;
    let active = -1, waiting = 0, touched = false;
    const turn = () => {
      waiting = 0;
      const middle = wheel.scrollLeft + wheel.clientWidth / 2, far = (x: HTMLElement) => Math.abs(x.offsetLeft - wheel.offsetLeft + x.offsetWidth / 2 - middle);
      box.style.setProperty('--q', String(clamp(wheel.scrollLeft / Math.max(1, wheel.scrollWidth - wheel.clientWidth))));
      const i = items.reduce((best, x, k) => (far(x) < far(items[best]!) ? k : best), 0);
      if (i === active) return;
      active = i;
      items.forEach((x, k) => x.toggleAttribute('data-activo', k === i));
      box.style.setProperty('--fondo', items[i]!.dataset.fondo!);
    };
    const later = () => { waiting ||= requestAnimationFrame(turn); };
    wheel.addEventListener('scroll', () => { if (wheel.scrollLeft > 4) touched = true; later(); }, { passive: true });
    addEventListener('resize', later);
    turn();
    // La primera vez que se ve, los platos se asoman un poco hacia el lado: así se entiende que hay más
    const seen = new IntersectionObserver(([e]) => {
      if (!e!.isIntersecting) return;
      seen.disconnect();
      if (!touched && moves.matches) wheel.setAttribute('data-asoma', '');
    }, { threshold: 0.8 });
    seen.observe(wheel);
    wheel.addEventListener('animationend', () => wheel.removeAttribute('data-asoma'));
    wheel.addEventListener('pointerdown', () => { // si se toca a medio asomarse, vuelve a su sitio sin salto
      if (!wheel.hasAttribute('data-asoma')) return;
      const from = getComputedStyle(items[0]!).transform;
      wheel.removeAttribute('data-asoma');
      items.forEach((x) => x.animate([{ transform: from }, { transform: 'none' }], { duration: 160, easing: 'ease-out' }));
    });
  }

  // Con el teclado, lo que tiene el foco siempre se ve
  index?.addEventListener('focusin', (e) => { const a = e.target as HTMLElement; if (a.matches(':focus-visible')) index.scrollTo({ left: a.offsetLeft - (index.clientWidth - a.offsetWidth) / 2, behavior: 'instant' }); });
  document.querySelectorAll<HTMLElement>('.rail').forEach((rail) => rail.addEventListener('focusin', (e) => {
    const t = e.target as HTMLElement;
    if (t.matches(':focus-visible')) t.closest('.rail > *')?.scrollIntoView({ block: 'nearest', inline: rail === wheel ? 'center' : 'nearest', behavior: 'instant' });
  }));
  if (!scenes.length && !index) return;

  let raf = 0, lastTime = 0;
  function frame(now: number) {
    raf = 0;
    const dt = Math.min(0.05, lastTime ? (now - lastTime) / 1000 : 1 / 60);
    const busy = root.classList.contains('mueve') && advance(dt);
    lastTime = busy ? now : 0;
    if (index) mark();
    remember();
    if (busy) ask();
  }
  /** Muelle: rigidez y freno (36 = lo justo para posarse sin rebotar). La hamburguesa no pasa de PACE por segundo: si se baja muy deprisa,
      se monta a su ritmo (en menos de un segundo) y todas las piezas se ven caer. Los platos de la bienvenida sí van pegados al dedo. */
  const STIFF = 320, DAMP = 36, LAG = 0.06, PACE = 1.5;
  function advance(dt: number) {
    let busy = false;
    for (const s of scenes) {
      const r = s.el.getBoundingClientRect(), to = clamp(s.to(s.el)), paced = s.el.dataset.escena === 'burger';
      // Fuera de la pantalla, o la primera vez, se coloca en su sitio sin animarse
      if (s.x < 0 || r.bottom < 0 || r.top > innerHeight) { s.x = to; s.v = 0; }
      else for (let k = 0; k < 4; k++) { s.v += ((to - s.x) * STIFF - s.v * DAMP) * (dt / 4); if (paced) s.v = Math.max(-PACE, Math.min(PACE, s.v)); s.x += s.v * (dt / 4); }
      if (!paced) s.x = Math.max(to - LAG, Math.min(to + LAG, s.x));
      if (Math.abs(to - s.x) < 0.0004 && Math.abs(s.v) < 0.004) { s.x = to; s.v = 0; } else busy = true;
      const p = Math.round(clamp(s.x) * 1e4) / 1e4;
      s.el.toggleAttribute('data-cerca', r.bottom > -innerHeight && r.top < innerHeight * 2); // solo entonces se reservan capas de memoria
      if (p !== s.last) { s.last = p; s.parts.forEach((x) => x.style.setProperty('--p', String(p))); }
    }
    return busy;
  }
  const ask = () => { raf ||= requestAnimationFrame(frame); };
  // Al girar el móvil cambian todas las alturas: se recuerda la sección y por dónde iba para volver al mismo sitio
  const blocks = scenes.length ? [...document.querySelectorAll<HTMLElement>('main > *')] : [];
  // clientWidth y no innerWidth: en el iPhone innerWidth encoge al ampliar con dos dedos y parecería un giro
  let width = root.clientWidth, place: { el: HTMLElement; at: number } | undefined;
  function remember() {
    if (root.clientWidth !== width) return;
    const el = blocks.filter((x) => x.offsetHeight > 0 && x.getBoundingClientRect().top <= 80).at(-1), r = el?.getBoundingClientRect();
    place = el && r && scrollY > 0 ? { el, at: clamp((80 - r.top) / r.height) } : undefined;
  }
  function setup() {
    const turned = root.clientWidth !== width, had = root.classList.contains('mueve');
    width = root.clientWidth;
    root.classList.toggle('mueve', moves.matches);
    if (turned && place) scrollTo({ top: place.el.getBoundingClientRect().top + scrollY - 79 + place.at * place.el.offsetHeight, behavior: 'instant' });
    // Safari cambia el alto al esconder su barra: ahí el movimiento sigue como iba, sin saltos
    scenes.forEach((s) => { s.last = -1; if (turned || had !== moves.matches) s.x = -1; if (!moves.matches) s.parts.forEach((x) => x.style.removeProperty('--p')); });
    ask();
  }
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', setup);
  moves.addEventListener('change', setup);
  document.fonts?.ready.then(setup);
  setup();
}
