/** "¿No sabes qué pedir?": platos de uno en uno. A la derecha se apunta, a la izquierda se pasa. */
import { allergenText, lacksData, optionName, priceText } from '../data/menu';
import { hiddenAllergens } from './filter';
import { catalog, getQty, setQty, summary, type Entry } from './list';
import { announce, calm } from './live';
import { onSwipe } from './swipe';

const id = (e: Entry) => e.key.split('/').slice(0, 2).join('/'); // "bocadillos/bocadillo-de-lomo", sin el formato

export function initDeck() {
  const deck = document.querySelector<HTMLElement>('[data-deck]');
  if (!deck) return;
  const $ = <T extends HTMLElement>(s: string) => deck.querySelector<T>(s)!;
  const stack = $('[data-deck-stack]'), done = $('[data-deck-done]');
  const plates = JSON.parse(deck.dataset.plates!) as Record<string, string>;
  const names = JSON.parse(deck.dataset.names!) as Record<string, string>;
  let queue: Entry[] = [], last: { e: Entry; yes: boolean } | null = null;

  /** Añade otra tanda al final, sin tocar las cartas que ya se ven. */
  function refill() {
    const off = hiddenAllergens(), seen = new Set(queue.map(id));
    const one = new Map<string, Entry>(); // un formato por plato (el bocadillo antes que el montadito)
    for (const e of catalog.values()) {
      if (e.price === null || seen.has(id(e))) continue;
      if (off.length && lacksData(e.dish)) continue; // sin dato: no se propone a quien filtra
      if (!off.some((a) => e.dish.allergens.includes(a))) one.set(id(e), e);
    }
    const pool = [...one.values()];
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j]!, pool[i]!]; }
    while (pool.length) { // que no salgan seguidos dos platos de la misma categoría
      const recent = queue.slice(-2).map((e) => e.slug);
      const i = pool.findIndex((e) => !recent.includes(e.slug));
      queue.push(...pool.splice(Math.max(0, i), 1));
    }
  }
  function card(e: Entry, i: number) {
    const el = document.createElement('div');
    el.className = 'carta-mazo';
    if (i) el.setAttribute('aria-hidden', 'true'); // las de detrás solo son decoración
    el.innerHTML = '<img alt="" width="160" height="160" draggable="false"><p data-c></p><p data-n></p><p data-d></p><p data-p></p><p data-a></p><b data-si aria-hidden="true">Me apetece</b><b data-no aria-hidden="true">Paso</b>';
    const set = (s: string, t: string) => { el.querySelector(s)!.textContent = t; };
    const img = el.querySelector('img')!;
    img.src = plates[id(e)]!;
    const cat = names[e.slug]!; // "Bocadillo de…" ya dice su categoría
    set('[data-c]', cat.slice(0, 5) === e.name.slice(0, 5) ? '' : cat);
    set('[data-n]', e.name);
    set('[data-d]', e.dish.description ?? '');
    set('[data-p]', [e.label, priceText(e.price)].filter(Boolean).join(' · '));
    set('[data-a]', allergenText(e.dish));
    return el;
  }
  function draw() {
    if (queue.length < 4) refill();
    const none = !queue.length;
    $('[data-deck-none]').hidden = !none;
    $('[data-deck-buttons]').hidden = stack.hidden = none;
    stack.replaceChildren(...queue.slice(0, 3).map(card).reverse());
    const top = stack.lastElementChild as HTMLElement | null;
    if (!top) return;
    top.dataset.top = '';
    const si = top.querySelector<HTMLElement>('[data-si]')!, no = top.querySelector<HTMLElement>('[data-no]')!;
    onSwipe(top, {
      axis: 'x', mouse: true,
      move: (d) => {
        top.style.transition = 'none';
        top.style.transform = `translateX(${d}px) rotate(${d / 18}deg)`;
        si.style.opacity = String(Math.max(0, Math.min(1, d / 90)));
        no.style.opacity = String(Math.max(0, Math.min(1, -d / 90)));
      },
      end: (d, v) => {
        if (Math.abs(d) > 80 || (Math.abs(d) > 40 && v > 0.5)) return choose(d > 0);
        top.style.transition = 'transform .2s'; top.style.transform = ''; si.style.opacity = no.style.opacity = '0';
      },
    });
  }
  const read = (e: Entry) => `${e.name}, ${priceText(e.price)}. ${allergenText(e.dish)}`;
  const tell = (text: string) => {
    const next = queue[0];
    done.hidden = false; done.querySelector('span')!.textContent = text;
    announce(`${text}${next ? ` Ahora: ${read(next)}` : ''}`);
  };
  function choose(yes: boolean) {
    const top = stack.querySelector<HTMLElement>('[data-top]');
    if (!top) return;
    const e = queue.shift()!;
    last = { e, yes };
    top.removeAttribute('data-top');
    if (yes) setQty(e.key, getQty(e.key) + 1);
    // La que sale se anima encima de la siguiente, que ya se puede usar
    top.style.pointerEvents = 'none';
    const leaving = [...stack.querySelectorAll('.sale'), top];
    top.classList.add('sale');
    draw();
    if (!calm()) {
      const now = stack.querySelector<HTMLElement>('[data-top]');
      now?.animate({ transform: ['rotate(3deg)', 'none'] }, { duration: 180, easing: 'ease-out' }); // las de detrás avanzan un puesto
      now?.previousElementSibling?.animate({ transform: ['rotate(-4deg)', 'rotate(3deg)'] }, { duration: 180, easing: 'ease-out' });
      stack.append(...leaving);
      top.animate({ transform: [top.style.transform || 'none', `translateX(${yes ? 130 : -130}%) rotate(${yes ? 20 : -20}deg)`] }, { duration: 220, easing: 'cubic-bezier(.2, .7, .3, 1)', fill: 'forwards' }).onfinish = () => top.remove();
    }
    tell(yes ? `Apuntado: ${optionName(e.name, e.label)}. Llevas ${summary()}.` : `Descartado: ${e.name}.`);
    $('[data-deck-list]').hidden = !yes;
  }
  let tapped = -1e4;
  const press = (yes: boolean) => (e: MouseEvent) => {
    if (e.detail && e.timeStamp - tapped < 350) return; // el segundo toque de un doble toque caería en un plato que aún no se ha visto
    tapped = e.timeStamp; choose(yes);
  };
  $('[data-deck-yes]').addEventListener('click', press(true));
  $('[data-deck-no]').addEventListener('click', press(false));
  $('[data-deck-undo]').addEventListener('click', () => {
    if (!last) return;
    const { e, yes } = last;
    if (yes) setQty(e.key, getQty(e.key) - 1);
    queue = [e, ...queue.filter((x) => id(x) !== id(e))]; last = null;
    draw(); done.hidden = true;
    $('[data-deck-yes]').focus({ preventScroll: true });
    announce(`Deshecho. Ahora: ${read(e)}`);
  });
  // Si cambia el filtro (aquí, en otra pestaña o al volver atrás), se quitan los platos que ya no valen
  let used = '';
  const redo = () => {
    const now = hiddenAllergens().join();
    if (now === used && queue.length) return;
    used = now; queue = []; last = null; done.hidden = true; draw();
  };
  addEventListener('barracu:filtro', redo);
  redo();
}
