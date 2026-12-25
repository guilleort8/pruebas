import { describe, expect, it } from 'vitest';
import { openingHours, specialDays } from '../data/business';
import { getOpenStatus, getZonedParts, shortStatus } from './openingHours';

// Semana de referencia (hora de Madrid, invierno, UTC+1):
// lunes 16/11/2026 … domingo 22/11/2026
const madrid = (day: number, time: string) => new Date(`2026-11-${day}T${time}:00+01:00`);
const status = (day: number, time: string) => getOpenStatus(openingHours, madrid(day, time));

describe('Abierto ahora', () => {
  it('lunes 10:00 → abierto, cierra a las 0:00', () => {
    expect(status(16, '10:00')).toEqual({ isOpen: true, label: 'Abierto ahora · cierra a las 0:00' });
  });
  it('martes 12:00 → cerrado, abre el miércoles a las 8:30', () => {
    expect(status(17, '12:00')).toEqual({ isOpen: false, label: 'Cerrado · abre el miércoles a las 8:30' });
  });
  it('martes 00:30 → cerrado (el turno del lunes acabó a medianoche)', () => {
    expect(status(17, '00:30')).toEqual({ isOpen: false, label: 'Cerrado · abre el miércoles a las 8:30' });
  });
  it('viernes 23:00 → abierto, cierra a la 1:30', () => {
    expect(status(20, '23:00')).toEqual({ isOpen: true, label: 'Abierto ahora · cierra a la 1:30' });
  });
  it('sábado 01:15 → abierto (turno del viernes)', () => {
    expect(status(21, '01:15')).toEqual({ isOpen: true, label: 'Abierto ahora · cierra a la 1:30' });
  });
  it('sábado 01:45 → cerrado, abre hoy a las 8:00', () => {
    expect(status(21, '01:45')).toEqual({ isOpen: false, label: 'Cerrado · abre hoy a las 8:00' });
  });
  it('domingo 08:00 → cerrado, abre hoy a las 8:30', () => {
    expect(status(22, '08:00')).toEqual({ isOpen: false, label: 'Cerrado · abre hoy a las 8:30' });
  });
  it('domingo 23:59 → abierto', () => {
    expect(status(22, '23:59')).toEqual({ isOpen: true, label: 'Abierto ahora · cierra a las 0:00' });
  });
  it('domingo 01:00 → abierto (turno del sábado)', () => {
    expect(status(22, '01:00').isOpen).toBe(true);
  });
  it('lunes 00:00 → cerrado (el domingo cierra a medianoche)', () => {
    expect(status(16, '00:00')).toEqual({ isOpen: false, label: 'Cerrado · abre hoy a las 8:30' });
  });
  it('usa la hora de Madrid y no la del dispositivo (también en horario de verano)', () => {
    // 22:30 UTC de un lunes de julio = 00:30 del martes en Madrid
    expect(getZonedParts(new Date('2026-07-13T22:30:00Z'))).toEqual({ dayIndex: 1, minutes: 30 });
  });
});

describe('Festivos y vacaciones', () => {
  const at = (day: number, time: string, special: { date: string; hours: null | { open: string; close: string } }[]) =>
    getOpenStatus(openingHours, madrid(day, time), 'Europe/Madrid', special);
  it('un día cerrado aparece cerrado y salta al siguiente abierto', () => {
    expect(at(19, '12:00', [{ date: '2026-11-19', hours: null }])).toEqual({ isOpen: false, label: 'Cerrado · abre el viernes a las 8:00' });
  });
  it('un horario especial sustituye al normal', () => {
    const day = [{ date: '2026-11-19', hours: { open: '10:00', close: '18:00' } }];
    expect(at(19, '9:00'.padStart(5, '0'), day).label).toBe('Cerrado · abre hoy a las 10:00');
    expect(at(19, '17:00', day).label).toBe('Abierto ahora · cierra a las 18:00');
    expect(at(19, '20:00', day).isOpen).toBe(false);
  });
  it('unas vacaciones largas dicen la fecha de vuelta', () => {
    const closed = Array.from({ length: 12 }, (_, i) => ({ date: `2026-11-${16 + i}`, hours: null }));
    expect(at(16, '12:00', closed).label).toBe('Cerrado · abre el 28 de noviembre a las 8:00');
  });
  it('si la víspera estuvo cerrada, no sigue abierto de madrugada', () => {
    expect(at(21, '01:15', [{ date: '2026-11-20', hours: null }]).isOpen).toBe(false);
  });
});

describe('Aviso corto de la cabecera', () => {
  it('dice cuándo cierra o cuándo abre', () => {
    expect(shortStatus(status(16, '10:00'))).toBe('Abierto hasta las 0:00');
    expect(shortStatus(status(17, '12:00'))).toBe('Cerrado · abre mié 8:30');
    expect(shortStatus(status(22, '08:00'))).toBe('Cerrado · abre hoy 8:30');
  });
});

describe('días especiales apuntados', () => {
  it('tienen fechas que existen, sin repetir, y horas bien escritas', () => {
    for (const d of specialDays) {
      expect(new Date(`${d.date}T12:00:00Z`).toISOString().slice(0, 10), `la fecha ${d.date} no existe`).toBe(d.date);
      if (d.hours) for (const h of [d.hours.open, d.hours.close]) expect(h).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
    }
    expect(new Set(specialDays.map((d) => d.date)).size).toBe(specialDays.length);
  });
});
