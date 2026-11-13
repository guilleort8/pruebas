/**
 * Todas las imágenes de la web, en un solo sitio.
 *
 * TODO: ahora mismo son imágenes provisionales (placeholders). Para poner las
 * fotos reales, sustituye los archivos de src/assets/img/ (o deja las fotos
 * nuevas en esa carpeta y cambia aquí la ruta) y revisa el texto `alt`.
 */
import type { ImageMetadata } from 'astro';

import hero from '../assets/img/hero.png';
import og from '../assets/img/og.png';
import flan from '../assets/img/flan.png';
import combos from '../assets/img/categoria-combos.png';
import productosDelMar from '../assets/img/categoria-productos-del-mar.png';
import ensaladas from '../assets/img/categoria-ensaladas.png';
import huevosRotos from '../assets/img/categoria-huevos-rotos.png';
import salchipapas from '../assets/img/categoria-salchipapas.png';
import raciones from '../assets/img/categoria-raciones.png';
import bocadillos from '../assets/img/categoria-bocadillos.png';
import tostajos from '../assets/img/categoria-tostajos.png';
import hamburguesas from '../assets/img/categoria-hamburguesas.png';
import sandwiches from '../assets/img/categoria-sandwiches.png';
import encargos from '../assets/img/categoria-encargos.png';
import galeria1 from '../assets/img/galeria-1.png';
import galeria2 from '../assets/img/galeria-2.png';
import galeria3 from '../assets/img/galeria-3.png';
import galeria4 from '../assets/img/galeria-4.png';
import galeria5 from '../assets/img/galeria-5.png';
import galeria6 from '../assets/img/galeria-6.png';

export type SiteImage = { src: ImageMetadata; alt: string };

export const images = {
  /** Fondo de la portada (decorativo: el texto va encima). */
  hero: { src: hero, alt: '' },
  /** Imagen al compartir la web en redes (1200×630). */
  og: { src: og, alt: 'Barracu, cocina tradicional y casera en Fuenlabrada' },
  flan: { src: flan, alt: 'Flan casero con nata y caramelo de Barracu' },
  /** Una por categoría de la carta; la clave coincide con la URL. */
  categories: {
    combos: { src: combos, alt: 'Combos de raciones de Barracu' },
    'productos-del-mar': { src: productosDelMar, alt: 'Productos del mar de Barracu' },
    ensaladas: { src: ensaladas, alt: 'Ensaladas de Barracu' },
    'huevos-rotos': { src: huevosRotos, alt: 'Huevos rotos de Barracu' },
    salchipapas: { src: salchipapas, alt: 'Salchipapas de Barracu' },
    raciones: { src: raciones, alt: 'Raciones de Barracu' },
    bocadillos: { src: bocadillos, alt: 'Bocadillos y montados de Barracu' },
    tostajos: { src: tostajos, alt: 'Tostajos de Barracu' },
    hamburguesas: { src: hamburguesas, alt: 'Hamburguesas de Barracu' },
    sandwiches: { src: sandwiches, alt: 'Sándwiches de Barracu' },
    encargos: { src: encargos, alt: 'Platos por encargo de Barracu' },
  } as Record<string, SiteImage>,
  /** Galería de platos de la portada (6 fotos). TODO: cambiar el alt al poner cada foto real. */
  gallery: [
    { src: galeria1, alt: 'Plato de Barracu (foto 1 de la galería)' },
    { src: galeria2, alt: 'Plato de Barracu (foto 2 de la galería)' },
    { src: galeria3, alt: 'Plato de Barracu (foto 3 de la galería)' },
    { src: galeria4, alt: 'Plato de Barracu (foto 4 de la galería)' },
    { src: galeria5, alt: 'Plato de Barracu (foto 5 de la galería)' },
    { src: galeria6, alt: 'Plato de Barracu (foto 6 de la galería)' },
  ] as SiteImage[],
};
