import { describe, expect, it } from 'vitest';
import file from '../data/menu-del-dia.json';
import { longDate, parseDailyMenus, parseExample, pickDate } from './dailyMenu';

const day = (fecha: string, extra = {}) => ({ fecha, primeros: ['A', 'B'], segundos: [{ nombre: 'C', alergenos: ['gluten'] }], ...extra });
const file_ = (...menus: object[]) => ({ precio: 13, incluye: 'Pan, vino, postre o café', menus });

describe('menú del día', () => {
  it('el archivo de la web es correcto', () => { expect(() => parseDailyMenus(file)).not.toThrow(); });
  it('admite cualquier número de platos, con o sin alérgenos, y ordena por fecha', () => {
    const [a, b] = parseDailyMenus(file_(day('2027-01-08', { precio: 15 }), day('2027-01-07')));
    expect([a!.fecha, a!.precio, b!.precio]).toEqual(['2027-01-07', 13, 15]);
    expect(a!.primeros).toHaveLength(2);
    expect(a!.segundos[0]).toEqual({ nombre: 'C', alergenos: ['gluten'] });
  });
  it('avisa de los errores antes de publicar', () => {
    for (const [bad, why] of [
      [day('2027-02-30'), /no existe/], [day('07/01/2027'), /no existe/], [day('2027-01-07', { primeros: [] }), /faltan los primeros/],
      [day('2027-01-07', { segundos: [{ nombre: 'X', alergenos: ['trigo'] }] }), /no reconocidos/], [day('2027-01-07', { precio: '13' }), /número/], [day('2027-01-07', { postres: ['X'] }), /no se reconoce/],
    ] as const) expect(() => parseDailyMenus(file_(bad))).toThrow(why);
    expect(() => parseDailyMenus(file_(day('2027-01-07'), day('2027-01-07')))).toThrow(/mismo día/);
  });
  it('enseña el de hoy o el siguiente, nunca uno pasado', () => {
    const dates = ['2027-01-07', '2027-01-09'];
    expect(pickDate(dates, '2027-01-07')).toBe('2027-01-07');
    expect(pickDate(dates, '2027-01-08')).toBe('2027-01-09');
    expect(pickDate(dates, '2027-01-10')).toBeUndefined();
  });
  it('lee el menú de muestra, con el precio de la casa', () => {
    expect(parseExample(file_())).toBeUndefined();
    expect(parseExample({ ...file_(), ejemplo: { primeros: ['A'], segundos: ['B'] } })).toMatchObject({ precio: 13, primeros: [{ nombre: 'A' }] });
    expect(() => parseExample({ ...file_(), ejemplo: { primeros: ['A'], segundos: [] } })).toThrow(/faltan los segundos/);
  });
  it('escribe la fecha en español', () => { expect(longDate('2026-12-24')).toBe('Jueves, 24 de diciembre'); });
});
