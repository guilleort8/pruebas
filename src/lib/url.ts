import { business } from '../data/business';

/** Prefijo de publicación sin barra final ("" o "/barracu-web"). */
const base = import.meta.env.BASE_URL.replace(/\/+$/, '');

/** Enlace interno que respeta `base`: url('/carta') → "/barracu-web/carta". */
export function url(path = '/'): string {
  const clean = path.replace(/^\/+/, '');
  return clean ? `${base}/${clean}` : `${base}/`;
}

/** Dirección definitiva (siempre barracu.es) de una ruta, para canonical y JSON-LD. */
export function canonicalUrl(path = '/'): string {
  const clean = path.replace(/^\/+/, '');
  return clean ? `${business.siteUrl}/${clean}` : `${business.siteUrl}/`;
}

/** Convierte la ruta de un archivo generado (con `base`) en su dirección definitiva en barracu.es. */
export function canonicalAssetUrl(assetPath: string): string {
  const withoutBase = base && assetPath.startsWith(base) ? assetPath.slice(base.length) : assetPath;
  return `${business.siteUrl}${withoutBase}`;
}
