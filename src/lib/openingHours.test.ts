import { describe, expect, it } from 'vitest';
import { openingHours } from '../data/business';
import { getOpenStatus, getZonedParts } from './openingHours';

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
