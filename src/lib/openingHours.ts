import type { DayHours, DayKey } from '../data/business';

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
): OpenStatus {
  // 1) ¿Sigue abierto el turno de ayer (cierre pasada la medianoche)?
  const yesterday = schedule[DAY_KEYS[(dayIndex + 6) % 7]!];
  if (yesterday) {
    const closes = closingMinutes(yesterday);
    if (closes > MINUTES_PER_DAY && minutes < closes - MINUTES_PER_DAY) {
      return { isOpen: true, label: `Abierto ahora · cierra ${formatHour(yesterday.close)}` };
    }
  }

  // 2) ¿Está dentro del turno de hoy?
  const today = schedule[DAY_KEYS[dayIndex]!];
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
  for (let offset = 1; offset <= 7; offset++) {
    const key = DAY_KEYS[(dayIndex + offset) % 7]!;
    const next = schedule[key];
    if (next) {
      return {
        isOpen: false,
        label: `Cerrado · abre el ${DAY_NAMES[key]} ${formatHour(next.open)}`,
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
): OpenStatus {
  const { dayIndex, minutes } = getZonedParts(date, timeZone);
  return getStatusAt(schedule, dayIndex, minutes);
}
