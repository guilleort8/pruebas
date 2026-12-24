/** Portada: escenas que avanzan con el scroll. Cada escena recibe `--p` (0 a 1) y el CSS hace el resto.
    `--p` persigue al dedo con un muelle: si se baja deprisa va deprisa, y al parar se posa sin tirones. */
import { calm } from './live';
import { onSwipe } from './swipe';

const clamp = (v: number) => Math.max(0, Math.min(1, v));

export function initScenes() {
  const scenes = [...document.querySelectorAll<HTMLElement>('[data-escena]')].map((el) => ({ el, stage: el.querySelector<HTMLElement>('[data-fijo]')!, last: -1, x: -1, v: 0 }));
  const index = document.querySelector<HTMLElement>('[data-indice]');
  if (!scenes.length && !index) return;
  const root = document.documentElement, moves = matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 30rem)');

  // ---- Índice de la portada: marca por dónde va ----
  const tabs = [...(index?.querySelectorAll<HTMLAnchorElement>('a[href^="#"]') ?? [])].map((a) => ({ a, to: document.querySelector<HTMLElement>(a.hash)! }));
  const heroStage = document.querySelector('[data-mantel]')?.closest<HTMLElement>('[data-fijo]');
  let current: HTMLAnchorElement | undefined;
  function mark() {
    const end = innerHeight + scrollY >= document.body.scrollHeight - 4;
    const inMenu = root.classList.contains('mueve') && Number(heroStage?.style.getPropertyValue('--p')) > 0.4;
    const on = end ? tabs.at(-1) : tabs.filter((t) => t.to.getBoundingClientRect().top < innerHeight * 0.4).at(-1) ?? (inMenu ? tabs[0] : undefined);
    if (on?.a === current) return;
    current?.removeAttribute('aria-current');
    current = on?.a;
    current?.setAttribute('aria-current', 'true');
    if (!index!.querySelector(':focus-visible')) index!.scrollTo({ left: current ? current.offsetLeft - (index!.clientWidth - current.offsetWidth) / 2 : 0, behavior: calm() ? 'auto' : 'smooth' });
  }

  /** Con el teclado no se espera al muelle: la escena se coloca de golpe. */
  const snap = () => scenes.forEach((s) => { s.x = -1; });

  // ---- Categorías que ruedan de lado ----
  const wheel = document.querySelector<HTMLElement>('[data-rueda]');
  const items = wheel ? [...wheel.querySelectorAll<HTMLElement>('[data-item]')] : [];
  const wheelScene = scenes.find((s) => s.el.contains(wheel));
  let active = -1;
  const range = (s: { el: HTMLElement; stage: HTMLElement }) => Math.max(1, s.el.offsetHeight - s.stage.offsetHeight);
  const pinned = () => !!wheelScene && root.classList.contains('mueve') && getComputedStyle(wheelScene.stage).position === 'sticky';
  const startOf = (el: HTMLElement) => el.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(el.querySelector('[data-fijo]')!).top || '0');
  function turn(p: number) {
    // Cada plato se queda un momento quieto en el centro antes de dar paso al siguiente
    const x = p * (items.length - 1), whole = Math.floor(x), t = clamp((x - whole - 0.5) * 1.4 + 0.5);
    wheelScene!.stage.style.setProperty('--q', String((whole + t * t * (3 - 2 * t)) / (items.length - 1)));
    const i = Math.round(x);
    if (i === active) return;
    active = i;
    items.forEach((x, k) => x.toggleAttribute('data-activo', k === i));
    wheelScene!.stage.style.setProperty('--fondo', items[i]!.dataset.fondo!);
  }
  if (wheelScene) {
    const go = (i: number, behavior: ScrollBehavior = 'smooth') => scrollTo({ top: startOf(wheelScene.el) + (range(wheelScene) * Math.max(0, Math.min(items.length - 1, i))) / (items.length - 1), behavior });
    items.forEach((x, i) => x.addEventListener('focusin', () => { if (pinned() && x.querySelector(':focus-visible')) { go(i, 'instant'); snap(); } }));
    const near = () => Math.round(clamp((scrollY - startOf(wheelScene.el)) / range(wheelScene)) * (items.length - 1));
    let from = 0, at = 0;
    onSwipe(wheelScene.stage, { // también se puede pasar de lado
      axis: 'x', ignore: () => !pinned() || Math.abs(wheelScene.stage.getBoundingClientRect().top - (parseFloat(getComputedStyle(wheelScene.stage).top) || 0)) > 2,
      move: (d) => { if (!from) { from = scrollY; at = near(); } scrollTo({ top: from - (d / items[0]!.offsetWidth) * (range(wheelScene) / (items.length - 1)), behavior: 'instant' }); },
      end: (d, v) => { if (from) go(Math.abs(d) > 40 && v > 0.3 ? at - Math.sign(d) : near()); from = 0; },
    });
  }

  // Con el teclado, lo que tiene el foco siempre se ve
  heroStage?.addEventListener('focusin', (e) => { if (root.classList.contains('mueve') && (e.target as Element).matches(':focus-visible')) { scrollTo({ top: 0, behavior: 'instant' }); (e.target as Element).scrollIntoView({ block: 'nearest', behavior: 'instant' }); snap(); } });
  index?.addEventListener('focusin', (e) => { const a = e.target as HTMLElement; if (a.matches(':focus-visible')) index.scrollTo({ left: a.offsetLeft - (index.clientWidth - a.offsetWidth) / 2, behavior: 'instant' }); });
  document.querySelectorAll<HTMLElement>('.rail').forEach((rail) => rail.addEventListener('focusin', (e) => {
    const t = e.target as HTMLElement;
    if (t.matches(':focus-visible') && !(rail === wheel && pinned())) t.closest('.rail > *')?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
  }));

  /** Con la letra muy ampliada una escena puede no caber en la pantalla: entonces la portada se queda quieta y completa. */
  const fits = () => scenes.every(({ stage }) => {
    if (getComputedStyle(stage).position !== 'sticky') return true;
    const box = stage.querySelector<HTMLElement>('.burger-caja');
    if (stage === heroStage) return (stage.firstElementChild as HTMLElement).offsetHeight <= stage.clientHeight;
    if (box) return box.scrollHeight <= box.clientHeight + 1;
    return !wheel?.closest('[data-fijo]')?.isSameNode(stage) || (stage.scrollHeight <= stage.clientHeight + 1 && Math.max(...items.map((x) => x.offsetHeight)) <= wheel.clientHeight + 8);
  });
  /** Parte de la pantalla que falta por subir cuando la escena ya empieza a moverse. */
  const before = (el: HTMLElement) => Number(el.dataset.antes ?? 0) * innerHeight;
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
  /** Muelle: rigidez y freno. Se para en unas tres décimas, casi sin pasarse. */
  const STIFF = 190, DAMP = 25, LAG = 0.16;
  function advance(dt: number) {
    let busy = false;
    for (const s of scenes) {
      const r = s.el.getBoundingClientRect();
      const top = parseFloat(getComputedStyle(s.stage).top) || 0;
      const to = clamp((top + before(s.el) - r.top) / (range(s) + before(s.el)));
      // Fuera de la pantalla, o la primera vez, se coloca en su sitio sin animarse
      if (s.x < 0 || r.bottom < 0 || r.top > innerHeight) { s.x = to; s.v = 0; }
      else for (let k = 0; k < 4; k++) { s.v += ((to - s.x) * STIFF - s.v * DAMP) * (dt / 4); s.x += s.v * (dt / 4); }
      s.x = Math.max(to - LAG, Math.min(to + LAG, s.x)); // en un deslizamiento muy rápido, nunca muy por detrás del dedo
      if (Math.abs(to - s.x) < 0.0004 && Math.abs(s.v) < 0.004) { s.x = to; s.v = 0; } else busy = true;
      const p = Math.round(clamp(s.x) * 1e4) / 1e4;
      if (p === s.last) continue;
      s.last = p;
      s.stage.style.setProperty('--p', String(p));
      if (s === wheelScene) turn(p);
    }
    return busy;
  }
  const ask = () => { raf ||= requestAnimationFrame(frame); };
  // Al girar el móvil cambian todas las alturas: se recuerda la sección y por dónde iba para volver al mismo sitio
  const blocks = scenes.length ? [...document.querySelectorAll<HTMLElement>('main > *')].filter((el) => el.offsetHeight > 0) : [];
  const span = (el: HTMLElement) => Math.max(1, el.offsetHeight - innerHeight);
  let width = innerWidth, place: { el: HTMLElement; at: number } | undefined;
  function remember() {
    if (innerWidth !== width) return;
    const el = blocks.filter((x) => x.getBoundingClientRect().top <= 80).at(-1);
    place = el && scrollY > 0 ? { el, at: clamp(-el.getBoundingClientRect().top / span(el)) } : undefined;
  }
  function setup() {
    const turned = innerWidth !== width, had = root.classList.contains('mueve');
    width = innerWidth;
    root.classList.toggle('mueve', moves.matches);
    if (moves.matches && !fits()) root.classList.remove('mueve');
    const now = root.classList.contains('mueve');
    const cloth = document.querySelector<HTMLElement>('[data-mantel]');
    if (cloth) cloth.parentElement!.style.setProperty('--sube', `${-cloth.offsetTop}px`);
    if (turned && place) scrollTo({ top: place.el.getBoundingClientRect().top + scrollY + place.at * span(place.el), behavior: 'instant' });
    // Safari cambia el alto al esconder su barra: ahí el movimiento sigue como iba, sin saltos
    scenes.forEach((s) => { s.last = -1; if (turned || had !== now) s.x = -1; if (!now) s.stage.style.removeProperty('--p'); });
    ask();
  }
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', setup);
  moves.addEventListener('change', setup);
  document.fonts?.ready.then(setup);
  setup();
}
