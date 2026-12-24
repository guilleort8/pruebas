/** Gesto de deslizar en un eje. Solo se activa si el movimiento va claramente en esa dirección. */
type Handlers = { axis: 'x' | 'y'; move: (d: number) => void; end: (d: number, speed: number) => void; ignore?: (e: PointerEvent) => boolean; mouse?: boolean };

export function onSwipe(el: HTMLElement, h: Handlers) {
  let id = -1, x0 = 0, y0 = 0, t0 = 0, d = 0, locked = false;
  el.addEventListener('pointerdown', (e) => {
    if (id !== -1 || (e.pointerType === 'mouse' && (!h.mouse || e.button !== 0)) || h.ignore?.(e)) return;
    id = e.pointerId; x0 = e.clientX; y0 = e.clientY; t0 = e.timeStamp; d = 0; locked = false;
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    const main = h.axis === 'x' ? dx : dy, cross = h.axis === 'x' ? dy : dx;
    if (!locked) {
      if (Math.abs(cross) > 12 && Math.abs(cross) > Math.abs(main)) { id = -1; return; }
      if (Math.abs(main) < 10 || Math.abs(main) < Math.abs(cross) * 1.4) return;
      locked = true;
      el.setPointerCapture(id);
    }
    d = main;
    h.move(d);
  });
  const finish = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    id = -1;
    if (!locked) return;
    const cancelled = e.type === 'pointercancel';
    h.end(cancelled ? 0 : d, cancelled ? 0 : Math.abs(d) / Math.max(1, e.timeStamp - t0));
    // Que soltar el dedo no cuente como un toque en lo que haya debajo
    const stop = (c: Event) => { c.preventDefault(); c.stopPropagation(); };
    el.addEventListener('click', stop, { capture: true, once: true });
    setTimeout(() => el.removeEventListener('click', stop, { capture: true }), 50);
  };
  el.addEventListener('pointerup', finish);
  el.addEventListener('pointercancel', finish);
}
