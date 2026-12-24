import type { DayHours, DayKey, SpecialDay } from '../data/business';

export type WeekSchedule = Record<DayKey, DayHours>;

export type OpenStatus = {
  isOpen: boolean;
  /** Texto listo para mostrar, p. ej. "Abierto ahora · cierra a la 1:30". */
  label: string;
};

/** Índice 0 = lunes … 6 = domingo. */
export const DAY_KEYS: DayKey[] = [
  'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo',
];

const DAY_NAMES: Record<DayKey, string> = {
  lunes: 'lunes',
  martes: 'martes',
  miercoles: 'miércoles',
  jueves: 'jueves',
  viernes: 'viernes',
  sabado: 'sábado',
  domingo: 'domingo',
};

const MINUTES_PER_DAY = 24 * 60;

function toMinutes(hhmm: string): number {
  const [h = 0, m = 0] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/** "08:30" → "a las 8:30"; "01:30" → "a la 1:30"; "00:00" → "a las 0:00". */
export function formatHour(hhmm: string): string {
  const [h = 0, m = 0] = hhmm.split(':').map(Number);
  const article = h === 1 ? 'a la' : 'a las';
  return `${article} ${h}:${String(m).padStart(2, '0')}`;
}

/** Minutos (desde las 00:00 del día de apertura) en los que cierra un turno. */
function closingMinutes(hours: { open: string; close: string }): number {
  const open = toMinutes(hours.open);
  const close = toMinutes(hours.close);
  return close <= open ? close + MINUTES_PER_DAY : close;
}

/**
 * Función pura: estado del local para un día de la semana (0 = lunes) y
 * los minutos transcurridos desde medianoche, ambos en hora de Madrid.
 */
export function getStatusAt(
  schedule: WeekSchedule,
  dayIndex: number,
  minutes: number,
  /** Horario especial de un día (0 = hoy, -1 = ayer…); `undefined` = el de siempre. */
  special: (offset: number) => DayHours | undefined = () => undefined,
  /** Nombre de un día lejano, p. ej. "8 de enero". */
  farDay: (offset: number) => string = () => '',
): OpenStatus {
  const hoursOn = (offset: number): DayHours => {
    const s = special(offset);
    return s !== undefined ? s : schedule[DAY_KEYS[(dayIndex + offset + 7) % 7]!];
  };
  // 1) ¿Sigue abierto el turno de ayer (cierre pasada la medianoche)?
  const yesterday = hoursOn(-1);
  if (yesterday) {
    const closes = closingMinutes(yesterday);
    if (closes > MINUTES_PER_DAY && minutes < closes - MINUTES_PER_DAY) {
      return { isOpen: true, label: `Abierto ahora · cierra ${formatHour(yesterday.close)}` };
    }
  }

  // 2) ¿Está dentro del turno de hoy?
  const today = hoursOn(0);
  if (today) {
    const opens = toMinutes(today.open);
    if (minutes >= opens && minutes < closingMinutes(today)) {
      return { isOpen: true, label: `Abierto ahora · cierra ${formatHour(today.close)}` };
    }
    if (minutes < opens) {
      return { isOpen: false, label: `Cerrado · abre hoy ${formatHour(today.open)}` };
    }
  }

  // 3) Cerrado: buscar la siguiente apertura.
  for (let offset = 1; offset <= 60; offset++) {
    const key = DAY_KEYS[(dayIndex + offset) % 7]!;
    const next = hoursOn(offset);
    if (next) {
      return {
        isOpen: false,
        label: `Cerrado · abre el ${offset < 7 ? DAY_NAMES[key] : farDay(offset) || DAY_NAMES[key]} ${formatHour(next.open)}`,
      };
    }
  }
  return { isOpen: false, label: 'Cerrado' };
}

/** Día de la semana (0 = lunes) y minutos desde medianoche en la zona horaria indicada. */
export function getZonedParts(
  date: Date,
  timeZone = 'Europe/Madrid',
): { dayIndex: number; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const dayIndex = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(get('weekday'));
  const minutes = (Number(get('hour')) % 24) * 60 + Number(get('minute'));
  return { dayIndex, minutes };
}

/** Estado del local en un instante concreto (por defecto, ahora). */
export function getOpenStatus(
  schedule: WeekSchedule,
  date: Date = new Date(),
  timeZone = 'Europe/Madrid',
  specialDays: SpecialDay[] = [],
): OpenStatus {
  const { dayIndex, minutes } = getZonedParts(date, timeZone);
  const today = isoDate(date, timeZone);
  const day = (offset: number) => { const d = new Date(`${today}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + offset); return d; };
  return getStatusAt(schedule, dayIndex, minutes,
    (offset) => specialDays.find((s) => s.date === day(offset).toISOString().slice(0, 10))?.hours,
    (offset) => new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(day(offset)));
}

/** Fecha "2026-12-24" en la zona horaria indicada. */
export function isoDate(date: Date, timeZone = 'Europe/Madrid'): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

/** Versión corta para la cabecera del móvil: "Abierto hasta las 0:00", "Cerrado · abre mié 8:30". */
export function shortStatus({ isOpen, label }: OpenStatus): string {
  if (isOpen) return label.replace('Abierto ahora · cierra a', 'Abierto hasta');
  return label.replace(/abre el ([^\s\d]{3})\S* a las? /, 'abre $1 ').replace(/ a las? /, ' ');
}
