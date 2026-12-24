/** Menú del día: comprueba src/data/menu-del-dia.json y decide qué menú toca enseñar. */
import { allergenLabels, type Allergen } from '../data/menu';

export type DailyDish = { nombre: string; alergenos: Allergen[] };
export type DailyMenu = { fecha: string; precio: number; incluye: string; primeros: DailyDish[]; segundos: DailyDish[] };

const isDate = (t: unknown): t is string => typeof t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t) && !Number.isNaN(Date.parse(t)) && new Date(t).toISOString().slice(0, 10) === t;
const isPrice = (n: unknown): n is number => typeof n === 'number' && n > 0 && n < 100;

/** Convierte el JSON en menús ordenados por fecha. Si algo está mal, falla con un mensaje claro y no se publica. */
export function parseDailyMenus(json: unknown): DailyMenu[] {
  const data = json as { precio?: unknown; incluye?: unknown; menus?: unknown };
  const fail = (where: string, why: string): never => { throw new Error(`menu-del-dia.json · ${where}: ${why}`); };
  if (!isPrice(data?.precio)) fail('precio', 'tiene que ser un número, por ejemplo 13 o 13.5');
  if (typeof data.incluye !== 'string') fail('incluye', 'falta el texto de lo que va incluido');
  if (!Array.isArray(data.menus)) fail('menus', 'tiene que ser una lista');
  const seen = new Set<string>();
  return (data.menus as Record<string, unknown>[]).map((m, i) => {
    if (!isDate(m.fecha)) return fail(`menú ${i + 1}`, `la fecha "${String(m.fecha)}" no existe o no tiene la forma 2027-01-15`);
    const { fecha } = m;
    if (seen.has(fecha)) fail(fecha, 'hay dos menús para el mismo día');
    seen.add(fecha);
    for (const k of Object.keys(m)) if (!['fecha', 'precio', 'incluye', 'primeros', 'segundos'].includes(k)) fail(fecha, `no se reconoce "${k}"`);
    if (m.precio !== undefined && !isPrice(m.precio)) fail(fecha, 'el precio tiene que ser un número');
    if (m.incluye !== undefined && typeof m.incluye !== 'string') fail(fecha, '"incluye" tiene que ser un texto');
    const dishes = (part: 'primeros' | 'segundos'): DailyDish[] => {
      const list = m[part];
      if (!Array.isArray(list) || !list.length) return fail(fecha, `faltan los ${part}`);
      return list.map((d: unknown) => {
        const { nombre, alergenos = [] } = (typeof d === 'string' ? { nombre: d } : d ?? {}) as { nombre?: unknown; alergenos?: unknown };
        if (typeof nombre !== 'string' || !nombre.trim()) return fail(fecha, `hay un plato sin nombre en ${part}`);
        if (!Array.isArray(alergenos) || alergenos.some((a) => !Object.hasOwn(allergenLabels, a))) return fail(fecha, `alérgenos no reconocidos en "${nombre}"`);
        return { nombre: nombre.trim(), alergenos: alergenos as Allergen[] };
      });
    };
    return { fecha, precio: (m.precio ?? data.precio) as number, incluye: (m.incluye ?? data.incluye) as string, primeros: dishes('primeros'), segundos: dishes('segundos') };
  }).sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/** Menú de muestra (`ejemplo` en el JSON): enseña la plantilla en la web de prueba mientras no haya menús. Nunca sale en la definitiva. */
export function parseExample(json: unknown): DailyMenu | undefined {
  const data = json as { ejemplo?: object };
  return data.ejemplo && parseDailyMenus({ ...data, menus: [{ ...data.ejemplo, fecha: '2000-01-01' }] })[0];
}

/** El de hoy o, si no hay, el siguiente ya apuntado. Nunca uno pasado. `dates` va en orden. */
export const pickDate = (dates: string[], today: string): string | undefined => dates.find((d) => d >= today);

/** "Jueves, 24 de diciembre" */
export function longDate(date: string): string {
  const t = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
  return t[0]!.toUpperCase() + t.slice(1);
}
