/**
 * Datos del negocio. TODO lo que se muestra en la web sobre el restaurante
 * (dirección, teléfono, horario, redes) sale de este archivo.
 */

export type DayKey =
  | 'lunes' | 'martes' | 'miercoles' | 'jueves' | 'viernes' | 'sabado' | 'domingo';

/** Horas en formato "HH:MM" (24 h). Si `close` es menor o igual que `open`, cierra de madrugada (día siguiente). */
export type DayHours = { open: string; close: string } | null; // null = cerrado

export const business = {
  name: 'Barracu',
  description:
    'Restaurante y bar de cocina tradicional y casera en Fuenlabrada. Raciones, bocadillos, tostajos, hamburguesas y productos del mar en un ambiente familiar.',
  address: {
    street: 'Esquina Av. del Vivero con Av. de los Pensamientos',
    postalCode: '28942',
    locality: 'Fuenlabrada',
    region: 'Madrid',
    country: 'ES',
  },
  mapsUrl: 'https://maps.app.goo.gl/x6yd6P1D6pGJqoyZ8',
  phoneDisplay: '912 39 20 95',
  phoneHref: 'tel:+34912392095',
  phoneE164: '+34912392095',
  email: 'restaurantebarracu@gmail.com',
  // TODO: añadir el número de WhatsApp (formato 34XXXXXXXXX). Vacío = no se muestra el botón.
  whatsapp: '',
  /** Dominio definitivo. Se usa siempre en canonical, JSON-LD y robots.txt. */
  siteUrl: 'https://barracu.es',
  social: {
    instagram: 'https://www.instagram.com/barracu_oficial/',
    tiktok: 'https://www.tiktok.com/@barracu_oficial',
    facebook: 'https://www.facebook.com/share/19fYMRw8ws/',
  },
  timeZone: 'Europe/Madrid',
  servesCuisine: 'Española',
  priceRange: '€€',
} as const;

/** Orden de la semana empezando en lunes. */
export const dayOrder: DayKey[] = [
  'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo',
];

export const dayLabels: Record<DayKey, string> = {
  lunes: 'Lunes',
  martes: 'Martes',
  miercoles: 'Miércoles',
  jueves: 'Jueves',
  viernes: 'Viernes',
  sabado: 'Sábado',
  domingo: 'Domingo',
};

/**
 * Días con horario distinto (festivos, vacaciones). Cambian solos el aviso de
 * "Abierto ahora" y la tabla de horario. `hours: null` = cerrado ese día.
 * Ejemplo: { date: '2027-01-01', hours: null, note: 'Año Nuevo' }
 */
export type SpecialDay = { date: string; hours: DayHours; note?: string };
// TODO: pedir al restaurante los festivos y las vacaciones
export const specialDays: SpecialDay[] = [];

/** Horario de apertura (zona horaria Europe/Madrid). */
export const openingHours: Record<DayKey, DayHours> = {
  lunes: { open: '08:30', close: '00:00' },
  martes: null,
  miercoles: { open: '08:30', close: '00:00' },
  jueves: { open: '08:30', close: '00:00' },
  viernes: { open: '08:00', close: '01:30' },
  sabado: { open: '08:00', close: '01:30' },
  domingo: { open: '08:30', close: '00:00' },
};
