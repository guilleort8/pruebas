/** Botón de precio que se apunta en "Mi lista". Lo usan la carta (al generar la web) y el buscador (en el navegador). */
import { priceText, type Option } from '../data/menu';

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function pickHtml(o: Option, name: string, cls = ''): string {
  if (o.price === null) return ''; // los encargos se piden por teléfono, no se apuntan
  const what = esc(`${name}${o.label ? ` en ${o.label.toLowerCase()}` : ''}`);
  const price = priceText(o.price);
  // Empieza por el texto visible, para quien maneja la web con la voz
  const label = esc(`${[o.label, price].filter(Boolean).join(' ')}. Apuntar ${name} en mi lista`);
  return `<div class="pick ${o.label ? '' : 'pick-solo'} ${cls}"><button type="button" data-sub="${o.key}" hidden aria-label="Quitar uno: ${what}">−</button>` +
    `<button type="button" data-add="${o.key}" data-label="${label}" aria-label="${label}"><span class="text-left leading-tight">${o.label ? `<span class="block text-[0.8125rem] font-normal">${o.label}</span> ` : ''}${price}</span><span class="mas" data-mas aria-hidden="true">+</span></button></div>`;
}
