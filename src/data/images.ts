/**
 * Todas las imágenes de la web, en un solo sitio.
 *
 * Cada plato usa su foto real (src/assets/fotos/categoria--plato.webp: la comida recortada
 * y servida siempre en el mismo plato blanco). Si no hay foto, sale su dibujo (src/assets/platos/).
 * TODO: faltan fotos de sepia, gambón, morcilla, nuggets,
 * revuelto, queso curado, bocadillo de beicon, tostajo matrimonio y hamburguesa Junior.
 */
import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';
import { categories, slugify } from './menu';
import og from '../assets/img/og.png';

export type SiteImage = { src: ImageMetadata; alt: string };

const drawings = import.meta.glob<{ default: ImageMetadata }>('../assets/platos/{*,carta/*}.svg', { eager: true });
const photos = import.meta.glob<{ default: ImageMetadata }>('../assets/fotos/*.webp', { eager: true });

/** Plato que representa a cada categoría. */
const cover: Record<string, string> = {
  combos: 'lacon-bravas-y-oreja-a-la-plancha', 'productos-del-mar': 'fritura-de-pescado', ensaladas: 'ensalada-barracu', 'huevos-rotos': 'huevos-rotos',
  salchipapas: 'salchipapas', raciones: 'cachopo-de-ternera-trinchado', bocadillos: 'bocadillo-de-lomo-a-la-plancha', tostajos: 'tostajo-de-carne',
  hamburguesas: 'hamburguesa-barracu', sandwiches: 'sandwich-vegetal', encargos: 'paella-mixta',
};

for (const c of categories) if (!c.dishes.some((d) => slugify(d.name) === cover[c.slug])) throw new Error(`images.ts · cover: el plato que representa a ${c.slug} (${cover[c.slug]}) ya no está en la carta`);

async function plate(name: string, drawing: string, width: number): Promise<string> {
  const photo = photos[`../assets/fotos/${name}.webp`]?.default;
  if (photo) return (await getImage({ src: photo, width: Math.min(width, photo.width), format: 'webp', quality: 78 })).src;
  const file = drawings[`../assets/platos/${drawing}.svg`];
  if (!file) throw new Error(`No hay foto ni dibujo de ${name} (ejecuta npm run platos)`);
  return file.default.src;
}

/** Imagen de una categoría, o "postre" para el flan. */
export const categoryPlate = (slug: string, width: number) => plate(cover[slug] ? `${slug}--${cover[slug]}` : slug, slug, width);

/** Postre principal del menú del día, en su propio plato y con su ángulo (scripts/fotos/tarta.py). */
export const cheesecake = (width: number) => plate('postre-tarta-de-queso', '', width);

/** Imagen de un plato concreto. `key` = "raciones/patatas-bravas". */
export const dishPlate = (key: string, width: number) => plate(key.replace('/', '--'), `carta/${key.replace('/', '--')}`, width);

/** Galería de la portada. Con la lista vacía, la sección no se muestra. */
export const gallery: SiteImage[] = [
  // TODO: { src: foto1, alt: 'Descripción de la foto' },
];

/** Imagen al compartir la web en redes (1200×630). */
export const ogImage: SiteImage = { src: og, alt: 'Barracu, cocina casera en Fuenlabrada' };
