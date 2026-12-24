/** "¿No sabes qué pedir?": platos de uno en uno. A la derecha se apunta, a la izquierda se pasa. */
import { formatPrice } from '../data/menu';
import { catalog, getQty, setQty, type Entry } from './list';
import { hiddenAllergens } from './filter';
import { onSwipe } from './swipe';

export function initDeck() {
  const deck = document.querySelector<HTMLElement>('[data-deck]');
  if (!deck) return;
  const stack = deck.querySelector<HTMLElement>('[data-deck-stack]')!;
  const live = deck.querySelector<HTMLElement>('[data-deck-live]')!;
  const done = deck.querySelector<HTMLElement>('[data-deck-done]')!;
  const plates = JSON.parse(deck.dataset.plates!) as Record<string, string>;
  const names = JSON.parse(deck.dataset.names!) as Record<string, string>;
  let queue: Entry[] = [];

  function refill() {
    const off = hiddenAllergens();
    const one = new Map<string, Entry>(); // un formato por plato (el bocadillo antes que el montadito)
    for (const e of catalog.values()) {
      if (off.length && !e.dish.allergens.length) continue; // sin dato: no se propone a quien filtra
      if (!off.some((a) => (e.dish.allergens as string[]).includes(a))) one.set(e.slug + e.name, e);
    }
    queue = [...one.values()];
    for (let i = queue.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [queue[i], queue[j]] = [queue[j]!, queue[i]!]; }
  }
  function card(e: Entry) {
    const el = document.createElement('div');
    el.className = 'carta-mazo';
    el.innerHTML = '<img alt="" width="170" height="170" draggable="false"><p data-c></p><p data-n></p><p data-d></p><p data-p></p><b data-si aria-hidden="true">Me apetece</b><b data-no aria-hidden="true">Paso</b>';
    el.querySelector('img')!.src = plates[e.slug]!;
    el.querySelector('[data-c]')!.textContent = names[e.slug]!;
    el.querySelector('[data-n]')!.textContent = e.name;
    el.querySelector('[data-d]')!.textContent = e.dish.description ?? '';
    el.querySelector('[data-p]')!.textContent = [e.label, formatPrice(e.price)].filter(Boolean).join(' · ');
    return el;
  }
  function draw() {
    if (queue.length < 3) refill();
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
        if (Math.abs(d) > 100 || (Math.abs(d) > 40 && v > 0.5)) return choose(d > 0);
        top.style.transition = 'transform .2s'; top.style.transform = ''; si.style.opacity = no.style.opacity = '0';
      },
    });
  }
  function choose(yes: boolean) {
    const top = stack.querySelector<HTMLElement>('[data-top]');
    if (!top) return;
    const e = queue.shift()!;
    top.removeAttribute('data-top');
    const out = `translateX(${yes ? 130 : -130}%) rotate(${yes ? 20 : -20}deg)`;
    if (yes) { setQty(e.key, getQty(e.key) + 1); done.hidden = false; done.querySelector('span')!.textContent = `${e.name}, apuntado.`; }
    // La que sale se anima encima de la siguiente, que ya se puede usar
    top.style.pointerEvents = 'none';
    const leaving = [...stack.querySelectorAll('.sale'), top];
    top.classList.add('sale');
    draw();
    stack.append(...leaving);
    top.animate({ transform: [top.style.transform || 'none', out] }, { duration: 240, easing: 'ease-in', fill: 'forwards' }).onfinish = () => top.remove();
    live.textContent = `${queue[0]!.name}, ${formatPrice(queue[0]!.price)}`;
  }
  deck.querySelector('[data-deck-yes]')!.addEventListener('click', () => choose(true));
  deck.querySelector('[data-deck-no]')!.addEventListener('click', () => choose(false));
  refill(); draw();
}
