/** Gesto de deslizar en un eje. Solo se activa si el movimiento va claramente en esa dirección. */
type Handlers = { axis: 'x' | 'y'; move: (d: number) => void; end: (d: number, speed: number) => void; ignore?: (e: PointerEvent) => boolean; mouse?: boolean };

export function onSwipe(el: HTMLElement, h: Handlers) {
  let id = -1, start = 10, x0 = 0, y0 = 0, d = 0, locked = false, trail: [number, number][] = [];
  const cancel = () => { id = -1; if (locked) { locked = false; h.end(0, 0); } };
  el.addEventListener('pointerdown', (e) => {
    if (id !== -1) return cancel(); // un segundo dedo: está ampliando, no deslizando
    if ((e.pointerType === 'mouse' && (!h.mouse || e.button !== 0)) || h.ignore?.(e) || (visualViewport?.scale ?? 1) > 1.01) return;
    id = e.pointerId; x0 = e.clientX; y0 = e.clientY; trail = []; d = 0; locked = false;
    start = (e.target as Element).closest('button, a') ? 24 : 10; // un toque tembloroso en un botón sigue siendo un toque
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    if (e.pointerType === 'mouse' && !e.buttons) return cancel(); // soltó el botón fuera
    const dx = e.clientX - x0, dy = e.clientY - y0;
    const main = h.axis === 'x' ? dx : dy, cross = h.axis === 'x' ? dy : dx;
    if (!locked) {
      if (Math.abs(cross) > 12 && Math.abs(cross) > Math.abs(main)) { id = -1; return; }
      if (Math.abs(main) < start || Math.abs(main) < Math.abs(cross) * 1.05) return;
      locked = true;
      el.setPointerCapture(id);
    }
    d = main;
    trail = [...trail.filter(([t]) => e.timeStamp - t < 100), [e.timeStamp, d]];
    h.move(d);
  });
  el.addEventListener('pointerup', (e) => {
    if (e.pointerId !== id) return;
    id = -1;
    if (!locked) return;
    locked = false;
    // La velocidad es la del final del gesto: pararse un momento antes de lanzar no cuenta
    const [t, from] = trail.find(([x]) => e.timeStamp - x < 100) ?? [e.timeStamp, d];
    h.end(d, Math.max(0, (d - from) * Math.sign(d)) / Math.max(16, e.timeStamp - t));
    // Que soltar el dedo no cuente como un toque en lo que haya debajo
    const stop = (c: Event) => { c.preventDefault(); c.stopPropagation(); };
    el.addEventListener('click', stop, { capture: true, once: true });
    setTimeout(() => el.removeEventListener('click', stop, { capture: true }), 50);
  });
  el.addEventListener('pointercancel', (e) => { if (e.pointerId === id) cancel(); });
}
