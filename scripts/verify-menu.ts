/**
 * Comprueba que la carta de src/data/menu.ts coincide con la carta acordada
 * con el restaurante: número de platos por categoría, nombres sin duplicar
 * y cada precio.
 *
 * Uso: npm run verify:menu
 *
 * Si la carta cambia a propósito (nuevo precio, nuevo plato…), actualiza
 * también la lista EXPECTED de abajo.
 */
import { categories, formatPrice, totalDishes } from '../src/data/menu';
import allergens from './alergenos-esperados.json';

type Expected = number | 'consultar' | [montadito: number | null, bocadillo: number | null];

const EXPECTED: Record<string, Record<string, Expected>> = {
  combos: {
    'Lacón, bravas y oreja a la plancha': 18,
    'Calamares, alioli y croquetas': 18,
    'Chopitos, alioli y cazón': 18,
  },
  'productos-del-mar': {
    'Fritura de pescado': 22,
    Chopitos: 14,
    'Sepia a la plancha': 14,
    'Rabas de calamar': 12,
    'Boquerones fritos': 13,
    'Boquerones en vinagre': 13,
    Calamares: 14,
    'Gambón a la plancha': 16,
    'Cazón adobado': 14,
  },
  ensaladas: {
    'Ensalada Barracu': 14,
    'Ensalada mixta': 10,
  },
  'huevos-rotos': {
    'Huevos rotos': 16,
  },
  salchipapas: {
    Salchipapas: 15,
  },
  raciones: {
    'Oreja a la plancha': 11,
    'Cachopo de ternera trinchado': 16.5,
    'Patatas bravioli': 8,
    'Patatas bravas': 7,
    'Patatas alioli': 7,
    'Chorizos al infierno': 11,
    'Lacón a la gallega': 11,
    'Croquetas de jamón': 10,
    'Morcilla de Burgos': 12,
    'Fingers de pollo': 11,
    'Nuggets de pollo': 11,
    'Revuelto de morcilla': 12,
    'Queso curado': 14,
  },
  bocadillos: {
    'Bocadillo de pollo crujiente': [6.5, 10],
    'Bocadillo Barracu': [null, 14],
    'Bocadillo de jamón serrano': [4.5, 7.5],
    'Bocadillo de calamares': [5.5, 8.5],
    'Bocadillo de lomo a la plancha': [4.5, 7.5],
    'Bocadillo de panceta': [4.5, 7.5],
    'Bocadillo de beicon': [4.5, 7.5],
    'Bocadillo de chorizo frito': [4.5, 7.5],
    'Bocadillo de salchichas frescas': [4.5, 7.5],
    'Bocadillo de morcilla de Burgos': [4.5, 7.5],
    'Bocadillo de tortilla de patatas': [4.5, 7],
    'Bocadillo de tortilla francesa': [4.5, null],
    'Bocadillo de oreja': [5.5, 8.5],
    'Bocadillo de lacón': [4.5, 7.5],
  },
  tostajos: {
    'Tostajo matrimonio': 9,
    'Tostajo de carne': 9,
    'Tostajo ahumado': 9,
    'Tostajo de jamón': 9,
    'Tostajo de atún': 9,
  },
  hamburguesas: {
    'Hamburguesa caramelizada': 11,
    'Hamburguesa Barracu': 11,
    'Hamburguesa de pollo crujiente': 9,
    'Hamburguesa Junior': 6,
  },
  sandwiches: {
    'Sándwich Especial Barracu': 9,
    'Sándwich vegetal': 6.5,
    'Sándwich mixto': 3.5,
  },
  encargos: {
    'Paella mixta': 'consultar',
    'Tortilla de patatas': 'consultar',
  },
};

const EXPECTED_TOTAL = 57;

const errors: string[] = [];
const show = (p: number | null | undefined) => (typeof p === 'number' ? formatPrice(p) : '—');

// 1) Mismas categorías y en el mismo orden
const expectedSlugs = Object.keys(EXPECTED);
const actualSlugs = categories.map((c) => c.slug);
if (expectedSlugs.join() !== actualSlugs.join()) {
  errors.push(`Categorías: se esperaba [${expectedSlugs.join(', ')}] y hay [${actualSlugs.join(', ')}]`);
}

// 2) Platos y precios de cada categoría
for (const category of categories) {
  const expected = EXPECTED[category.slug];
  if (!expected) continue;
  const expectedNames = Object.keys(expected);

  if (category.dishes.length !== expectedNames.length) {
    errors.push(`${category.slug}: se esperaban ${expectedNames.length} platos y hay ${category.dishes.length}`);
  }
  for (const name of expectedNames) {
    if (!category.dishes.some((d) => d.name === name)) errors.push(`${category.slug}: falta "${name}"`);
  }

  for (const dish of category.dishes) {
    const want = expected[dish.name];
    if (want === undefined) {
      errors.push(`${category.slug}: "${dish.name}" no está en la carta acordada`);
    } else if (want === 'consultar') {
      if (dish.price !== undefined || dish.prices !== undefined || dish.priceNote !== 'Consultar por teléfono') {
        errors.push(`${category.slug}: "${dish.name}" debe ser "Consultar por teléfono", sin precio`);
      }
    } else if (Array.isArray(want)) {
      const [montadito, bocadillo] = want;
      if (!dish.prices || dish.prices.montadito !== montadito || dish.prices.bocadillo !== bocadillo || dish.price !== undefined) {
        errors.push(
          `${category.slug}: "${dish.name}" debe costar ${show(montadito)} / ${show(bocadillo)} y tiene ${show(dish.prices?.montadito)} / ${show(dish.prices?.bocadillo)}`,
        );
      }
    } else if (dish.price !== want || dish.prices !== undefined) {
      errors.push(`${category.slug}: "${dish.name}" debe costar ${show(want)} y tiene ${show(dish.price)}`);
    }
  }
}

// 3) Ningún nombre repetido dentro de una categoría, ni entre categorías
const seen = new Map<string, string>();
for (const category of categories) {
  for (const dish of category.dishes) {
    const key = dish.name.trim().toLowerCase();
    const previous = seen.get(key);
    if (previous) errors.push(`Nombre duplicado: "${dish.name}" (${previous} y ${category.slug})`);
    seen.set(key, category.slug);
  }
}

// 4) Alérgenos: ninguno cambia sin querer. Si el usuario confirma un cambio, se cambia también en alergenos-esperados.json
const wanted = allergens as Record<string, string>;
const now = Object.fromEntries(categories.flatMap((c) => c.dishes.map((d) => [d.name, [...[...d.allergens].sort(), ...(d.noData ? [`sin datos ${d.noData}`] : [])].join(', ')])));
for (const name of new Set([...Object.keys(wanted), ...Object.keys(now)])) {
  if (wanted[name] !== now[name]) errors.push(`Alérgenos de "${name}": se esperaba [${wanted[name] ?? 'plato desconocido'}] y hay [${now[name] ?? 'plato quitado'}]`);
}

// 5) Total
if (totalDishes !== EXPECTED_TOTAL) {
  errors.push(`Total: se esperaban ${EXPECTED_TOTAL} platos y hay ${totalDishes}`);
}

if (errors.length) {
  console.error(`✗ La carta NO coincide (${errors.length} problema${errors.length === 1 ? '' : 's'}):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

for (const category of categories) {
  console.log(`✓ ${category.name}: ${category.dishes.length}`);
}
console.log(`✓ Carta correcta: ${totalDishes} platos en ${categories.length} categorías, sin duplicados y con todos los precios verificados.`);
