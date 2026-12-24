/**
 * Todas las imágenes de la web, en un solo sitio.
 *
 * Mientras no haya fotos reales se usan platos ilustrados (src/assets/platos/).
 * TODO: añadir las fotos del restaurante. Se copian en src/assets/img/, se importan
 * aquí y se ponen en `photos`; la web sustituye sola el dibujo por la foto.
 */
import type { ImageMetadata } from 'astro';
import og from '../assets/img/og.png';

export type SiteImage = { src: ImageMetadata; alt: string };

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/platos/*.svg', { eager: true });

/** Dirección del dibujo de una categoría (o "postre"). */
export function plateUrl(slug: string): string {
  const file = files[`../assets/platos/${slug}.svg`];
  if (!file) throw new Error(`No existe el dibujo ${slug}.svg (ejecuta npm run platos)`);
  return file.default.src;
}

const dishFiles = import.meta.glob<{ default: ImageMetadata }>('../assets/platos/carta/*.svg', { eager: true });

/** Dirección del dibujo de un plato concreto. `key` = "raciones/patatas-bravas". */
export function dishPlateUrl(key: string): string {
  const file = dishFiles[`../assets/platos/carta/${key.replace('/', '--')}.svg`];
  if (!file) throw new Error(`No existe el dibujo de ${key} (ejecuta npm run platos)`);
  return file.default.src;
}

/** Fotos reales. Clave = URL de la categoría, o "postre" para el flan. */
export const photos: Record<string, SiteImage> = {
  // TODO: 'productos-del-mar': { src: fotoMar, alt: 'Fritura de pescado de Barracu' },
};

/** Galería de la portada. Con la lista vacía, la sección no se muestra. */
export const gallery: SiteImage[] = [
  // TODO: { src: foto1, alt: 'Descripción de la foto' },
];

/** Imagen al compartir la web en redes (1200×630). */
export const ogImage: SiteImage = { src: og, alt: 'Barracu, cocina casera en Fuenlabrada' };
