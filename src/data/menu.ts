/**
 * Carta completa de Barracu. Todos los precios llevan IVA incluido.
 * Cambiar un precio o un plato aquí lo cambia en toda la web
 * (página de la categoría, hub de carta, contador de platos y datos para Google).
 *
 * Si cambias la carta, actualiza también las cifras de scripts/verify-menu.ts.
 */

export type Allergen =
  | 'gluten' | 'crustaceos' | 'huevo' | 'pescado' | 'cacahuetes' | 'soja'
  | 'lacteos' | 'frutos-cascara' | 'apio' | 'mostaza' | 'sesamo'
  | 'sulfitos' | 'altramuces' | 'moluscos';

/** Etiquetas visibles de los 14 alérgenos de declaración obligatoria en la UE. */
export const allergenLabels: Record<Allergen, string> = {
  gluten: 'Gluten',
  crustaceos: 'Crustáceos',
  huevo: 'Huevo',
  pescado: 'Pescado',
  cacahuetes: 'Cacahuetes',
  soja: 'Soja',
  lacteos: 'Lácteos',
  'frutos-cascara': 'Frutos de cáscara',
  apio: 'Apio',
  mostaza: 'Mostaza',
  sesamo: 'Sésamo',
  sulfitos: 'Sulfitos',
  altramuces: 'Altramuces',
  moluscos: 'Moluscos',
};

export type Dish = {
  name: string;
  description?: string;
  /** Precio único. */
  price?: number;
  /** Solo bocadillos. `null` = ese formato no existe. */
  prices?: { montadito: number | null; bocadillo: number | null };
  /** P. ej. "Consultar por teléfono". */
  priceNote?: string;
  allergens: Allergen[];
  /** Parte del plato de la que no tenemos datos de alérgenos, p. ej. "de las bravas". */
  noData?: string;
  /** Otras palabras por las que se busca, p. ej. "niños". */
  keywords?: string;
};

type CategoryData = {
  /** Coincide con la URL. */
  slug: string;
  /** Nombre visible. */
  name: string;
  /** Nombre en la tarjeta del hub. */
  cardName: string;
  /** Una frase para la cabecera de la página. */
  intro: string;
  /** Otras palabras con las que se busca esta categoría. */
  keywords?: string;
  /** Nota al pie de la categoría. */
  note?: string;
  /** Categoría que se pide por teléfono (sin precios ni alérgenos por plato). */
  byPhone?: boolean;
  dishes: Dish[];
};

export type Category = CategoryData & {
  seoTitle: string;
  seoDescription: string;
};

/** 11 → "11,00 €" · 16.5 → "16,50 €" */
export function formatPrice(value: number): string {
  return `${value.toFixed(2).replace('.', ',')} €`;
}

/** Suplementos de bocadillos y montados (se usa en la nota al pie de la tabla). */
export const supplements = { montadito: 1, bocadillo: 1.5 };

// Alérgenos: suma de los del encargo inicial y los iconos de la web anterior (barracu.es, leídos el 24-12-2026).
// TODO: validar alérgenos con el restaurante (p. ej. barracu.es avisa de crustáceos en calamares, chopitos, sepia y rabas)
const categoryData: CategoryData[] = [
  {
    slug: 'combos',
    name: 'Combos',
    cardName: 'Combos',
    intro: 'Tres platos juntos a un solo precio.',
    dishes: [
      { name: 'Lacón, bravas y oreja a la plancha', price: 18, allergens: ['gluten'], noData: 'del lacón y las bravas' },
      {
        name: 'Calamares, alioli y croquetas',
        price: 18,
        allergens: ['moluscos', 'huevo', 'gluten', 'lacteos', 'soja', 'crustaceos'],
      },
      {
        name: 'Chopitos, alioli y cazón',
        price: 18,
        allergens: ['moluscos', 'huevo', 'gluten', 'lacteos', 'sulfitos', 'pescado', 'crustaceos'],
        keywords: 'pescado',
      },
    ],
  },
  {
    slug: 'productos-del-mar',
    name: 'Productos del mar',
    cardName: 'Productos del mar',
    intro: 'Fritos, a la plancha y en vinagre.',
    keywords: 'marisco pescado',
    dishes: [
      {
        name: 'Fritura de pescado',
        description: 'Cazón, chopitos, boquerones fritos, calamares y gambón.',
        price: 22,
        allergens: ['crustaceos', 'moluscos', 'pescado', 'gluten', 'huevo', 'soja', 'lacteos'],
      },
      {
        name: 'Chopitos',
        description: 'Chopitos fritos y crujientes.',
        price: 14,
        allergens: ['moluscos', 'gluten', 'huevo', 'crustaceos'],
      },
      {
        name: 'Sepia a la plancha',
        description: 'Sepia tierna a la plancha.',
        price: 14,
        allergens: ['moluscos', 'crustaceos'],
      },
      {
        name: 'Rabas de calamar',
        description: 'Rabas fritas con alioli.',
        price: 12,
        allergens: ['moluscos', 'gluten', 'huevo', 'crustaceos'],
      },
      {
        name: 'Boquerones fritos',
        description: 'Boquerones frescos fritos y crujientes.',
        price: 13,
        allergens: ['pescado', 'gluten'],
      },
      {
        name: 'Boquerones en vinagre',
        description: 'Boquerones marinados en vinagre.',
        price: 13,
        allergens: ['pescado', 'sulfitos'],
      },
      {
        name: 'Calamares',
        description: 'Calamares a la romana con limón.',
        price: 14,
        allergens: ['moluscos', 'gluten', 'crustaceos'],
      },
      {
        name: 'Gambón a la plancha',
        description: 'Gambones grandes y jugosos a la plancha.',
        price: 16,
        allergens: ['crustaceos'],
      },
      {
        name: 'Cazón adobado',
        description: 'Cazón marinado y frito, al estilo andaluz.',
        price: 14,
        allergens: ['pescado', 'gluten', 'sulfitos'],
      },
    ],
  },
  {
    slug: 'ensaladas',
    name: 'Ensaladas',
    cardName: 'Ensaladas',
    intro: 'La de la casa, con queso de cabra, o la mixta de siempre.',
    dishes: [
      {
        name: 'Ensalada Barracu',
        description:
          'Lechuga, tomate, cebolla caramelizada, queso de cabra, jamón, frutos secos y crema de vinagre / vinagre de Módena.',
        price: 14,
        allergens: ['lacteos', 'frutos-cascara', 'sulfitos', 'mostaza', 'gluten', 'huevo', 'pescado'],
      },
      {
        name: 'Ensalada mixta',
        description: 'Lechuga, tomate, cebolla, espárragos, huevo cocido y atún.',
        price: 10,
        allergens: ['huevo', 'pescado', 'gluten'],
      },
    ],
  },
  {
    slug: 'huevos-rotos',
    name: 'Huevos rotos',
    cardName: 'Huevos rotos',
    intro: 'Elige con qué los quieres: chorizo, oreja, jamón o beicon.',
    dishes: [
      {
        name: 'Huevos rotos',
        description: 'A elegir con chorizo, oreja, jamón o beicon.',
        price: 16,
        allergens: ['huevo', 'gluten'],
      },
    ],
  },
  {
    slug: 'salchipapas',
    name: 'Salchipapas',
    cardName: 'Salchipapas',
    intro: 'Salchichas, patatas fritas y salsas.',
    dishes: [
      {
        name: 'Salchipapas',
        description: 'Salchichas y patatas fritas servidas con salsas.',
        price: 15,
        allergens: ['gluten', 'mostaza', 'lacteos'],
      },
    ],
  },
  {
    slug: 'raciones',
    name: 'Raciones',
    cardName: 'Raciones',
    intro: 'Para poner en el centro y que cada uno pique.',
    dishes: [
      {
        name: 'Oreja a la plancha',
        description: 'Oreja de cerdo a la plancha, crujiente y dorada.',
        price: 11,
        allergens: ['gluten'],
      },
      {
        name: 'Cachopo de ternera trinchado',
        description: 'Filetes de ternera rellenos de jamón serrano y queso, empanados y fritos.',
        price: 16.5,
        allergens: ['gluten', 'huevo', 'lacteos'],
      },
      {
        name: 'Patatas bravioli',
        description: 'Patatas con salsa brava y alioli.',
        price: 8,
        allergens: ['huevo', 'gluten'],
      },
      {
        name: 'Patatas bravas',
        description: 'Patatas fritas con salsa brava picante.',
        price: 7,
        allergens: [],
      },
      {
        name: 'Patatas alioli',
        description: 'Patatas fritas con salsa alioli.',
        price: 7,
        allergens: ['huevo'],
      },
      {
        name: 'Chorizos al infierno',
        description: 'Chorizos picantes.',
        price: 11,
        allergens: [],
      },
      {
        name: 'Lacón a la gallega',
        description: 'Lacón tierno con pimentón y patatas.',
        price: 11,
        allergens: [],
      },
      {
        name: 'Croquetas de jamón',
        description: 'Croquetas cremosas de jamón serrano.',
        price: 10,
        allergens: ['gluten', 'huevo', 'lacteos'],
      },
      {
        name: 'Morcilla de Burgos',
        description: 'Morcilla de arroz con pimientos.',
        price: 12,
        allergens: ['gluten'],
      },
      {
        name: 'Fingers de pollo',
        keywords: 'niños infantil',
        description: 'Tiras de pollo empanado con salsas.',
        price: 11,
        allergens: ['gluten', 'huevo'],
      },
      {
        name: 'Nuggets de pollo',
        keywords: 'niños infantil',
        description: 'Bocados de pollo empanado.',
        price: 11,
        allergens: ['gluten', 'huevo'],
      },
      {
        name: 'Revuelto de morcilla',
        description: 'Revuelto de huevo con morcilla y cebolla caramelizada.',
        price: 12,
        allergens: ['huevo', 'gluten'],
      },
      {
        name: 'Queso curado',
        description: 'Ración de queso curado.',
        price: 14,
        allergens: ['lacteos'],
      },
    ],
  },
  {
    slug: 'bocadillos',
    name: 'Bocadillos y montados',
    cardName: 'Bocadillos y montados',
    intro: 'Casi todos en dos tamaños: montadito o bocadillo.',
    note: `Coste por suplemento: ${formatPrice(supplements.montadito)} en montadito · ${formatPrice(supplements.bocadillo)} en bocadillo.`,
    dishes: [
      {
        name: 'Bocadillo de pollo crujiente',
        description: 'Pollo empanado crujiente, lechuga, tomate y alioli.',
        prices: { montadito: 6.5, bocadillo: 10 },
        allergens: ['gluten', 'huevo'],
      },
      {
        name: 'Bocadillo Barracu',
        description: 'Lomo con queso y alioli, pimiento, tomate y huevo frito.',
        prices: { montadito: null, bocadillo: 14 },
        allergens: ['gluten', 'huevo', 'lacteos'],
      },
      {
        name: 'Bocadillo de jamón serrano',
        description: 'Jamón serrano con tomate en pan crujiente.',
        prices: { montadito: 4.5, bocadillo: 7.5 },
        allergens: ['gluten'],
      },
      {
        name: 'Bocadillo de calamares',
        description: 'Calamares fritos y dorados.',
        prices: { montadito: 5.5, bocadillo: 8.5 },
        allergens: ['gluten', 'moluscos', 'crustaceos'],
      },
      {
        name: 'Bocadillo de lomo a la plancha',
        description: 'Lomo de cerdo a la plancha.',
        prices: { montadito: 4.5, bocadillo: 7.5 },
        allergens: ['gluten'],
      },
      {
        name: 'Bocadillo de panceta',
        description: 'Panceta jugosa y crujiente.',
        prices: { montadito: 4.5, bocadillo: 7.5 },
        allergens: ['gluten'],
      },
      {
        name: 'Bocadillo de beicon',
        description: 'Beicon a la plancha.',
        prices: { montadito: 4.5, bocadillo: 7.5 },
        allergens: ['gluten'],
      },
      {
        name: 'Bocadillo de chorizo frito',
        description: 'Chorizo frito.',
        prices: { montadito: 4.5, bocadillo: 7.5 },
        allergens: ['gluten'],
      },
      {
        name: 'Bocadillo de salchichas frescas',
        description: 'Salchichas frescas fritas.',
        prices: { montadito: 4.5, bocadillo: 7.5 },
        allergens: ['gluten'],
      },
      {
        name: 'Bocadillo de morcilla de Burgos',
        description: 'Morcilla de Burgos.',
        prices: { montadito: 4.5, bocadillo: 7.5 },
        allergens: ['gluten'],
      },
      {
        name: 'Bocadillo de tortilla de patatas',
        description: 'Tortilla de patatas casera.',
        prices: { montadito: 4.5, bocadillo: 7 },
        allergens: ['gluten', 'huevo'],
      },
      {
        name: 'Bocadillo de tortilla francesa',
        description: 'Tortilla francesa.',
        prices: { montadito: 4.5, bocadillo: null },
        allergens: ['gluten', 'huevo'],
      },
      {
        name: 'Bocadillo de oreja',
        description: 'Oreja a la plancha en pan crujiente.',
        prices: { montadito: 5.5, bocadillo: 8.5 },
        allergens: ['gluten'],
      },
      {
        name: 'Bocadillo de lacón',
        description: 'Lacón.',
        prices: { montadito: 4.5, bocadillo: 7.5 },
        allergens: ['gluten'],
      },
    ],
  },
  {
    slug: 'tostajos',
    name: 'Tostajos',
    cardName: 'Tostajos',
    intro: 'Rebanadas de pan con carne, pescado o jamón. Todos al mismo precio.',
    dishes: [
      {
        name: 'Tostajo matrimonio',
        description: 'Pan crujiente con boquerones en vinagre, anchoas y tomate.',
        keywords: 'pescado',
        price: 9,
        allergens: ['gluten', 'pescado', 'sulfitos'],
      },
      {
        name: 'Tostajo de carne',
        description: 'Lomo de cerdo con queso y pimientos.',
        price: 9,
        allergens: ['gluten', 'lacteos'],
      },
      {
        name: 'Tostajo ahumado',
        description: 'Salmón ahumado con queso Philadelphia.',
        keywords: 'pescado',
        price: 9,
        allergens: ['gluten', 'pescado', 'lacteos'],
      },
      {
        name: 'Tostajo de jamón',
        description: 'Jamón serrano con tomate, huevos fritos y aceite de oliva.',
        price: 9,
        allergens: ['gluten', 'huevo'],
      },
      {
        name: 'Tostajo de atún',
        description: 'Atún con pimientos rojos.',
        keywords: 'pescado',
        price: 9,
        allergens: ['gluten', 'pescado'],
      },
    ],
  },
  {
    slug: 'hamburguesas',
    name: 'Hamburguesas',
    cardName: 'Hamburguesas',
    intro: 'De la Junior a la doble de la casa.',
    dishes: [
      {
        name: 'Hamburguesa caramelizada',
        description:
          'Hamburguesa de carne Angus 250 g acompañada de lechuga y tomate con cebolla caramelizada y queso de cabra (patatas fritas incluidas).',
        price: 11,
        allergens: ['gluten', 'lacteos'],
      },
      {
        name: 'Hamburguesa Barracu',
        description:
          'Lechuga, tomate, cebolla, huevo frito, doble de carne, doble de queso, jamón york y serrano (patatas fritas incluidas).',
        price: 11,
        allergens: ['gluten', 'huevo', 'lacteos'],
      },
      {
        name: 'Hamburguesa de pollo crujiente',
        description: 'Pollo empanado con Corn Flakes, lechuga, tomate, beicon, queso y cebolla (patatas fritas incluidas).',
        price: 9,
        allergens: ['gluten', 'huevo', 'lacteos'],
      },
      {
        name: 'Hamburguesa Junior',
        keywords: 'niños infantil',
        description: 'Hamburguesa sencilla de carne y queso (patatas fritas incluidas).',
        price: 6,
        allergens: ['gluten', 'lacteos'],
      },
    ],
  },
  {
    slug: 'sandwiches',
    name: 'Sándwiches',
    cardName: 'Sándwiches',
    intro: 'Del mixto al de tres pisos.',
    dishes: [
      {
        name: 'Sándwich Especial Barracu',
        description:
          'Tres pisos de pan con lechuga, tomate, atún, espárragos, jamón york, beicon, queso y tortilla francesa (patatas fritas incluidas).',
        price: 9,
        allergens: ['gluten', 'pescado', 'huevo', 'lacteos'],
      },
      {
        name: 'Sándwich vegetal',
        description: 'Lechuga, tomate, huevo cocido, atún y espárragos (patatas fritas incluidas).',
        price: 6.5,
        allergens: ['gluten', 'huevo', 'pescado'],
      },
      {
        name: 'Sándwich mixto',
        description: 'Sándwich clásico de jamón y queso (patatas fritas incluidas).',
        price: 3.5,
        allergens: ['gluten', 'lacteos'],
      },
    ],
  },
  {
    slug: 'encargos',
    name: 'Encargos personalizados',
    cardName: 'Encargos',
    keywords: 'encargar',
    intro: 'Esto lo hacemos por encargo. Llámanos y lo hablamos.',
    byPhone: true,
    dishes: [
      {
        name: 'Paella mixta',
        description: 'Por encargo, mínimo 2 personas.',
        keywords: 'arroz',
        priceNote: 'Consultar por teléfono',
        allergens: [],
      },
      {
        name: 'Tortilla de patatas',
        description: 'Hecha por encargo, para compartir.',
        priceNote: 'Consultar por teléfono',
        allergens: [],
      },
    ],
  },
];

/** "Croquetas de jamón" → "croquetas-de-jamon" */
export function slugify(text: string): string {
  return normalize(text).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** Texto en minúsculas y sin acentos, para buscar. */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/** Algo que se puede apuntar en "Mi lista": un plato en un formato concreto. */
export type Option = { key: string; label: string; /** `null` = precio a consultar por teléfono. */ price: number | null };

export const priceText = (price: number | null) => (price === null ? 'A consultar' : formatPrice(price));

/** Un montadito no se puede leer como bocadillo: "Montadito de calamares". */
export const optionName = (name: string, label: string) => (label !== 'Montadito' ? name : /^Bocadillo\b/.test(name) ? name.replace('Bocadillo', 'Montadito') : `${name} (montadito)`);

/** Formatos disponibles de un plato (uno, o montadito/bocadillo). */
export function dishOptions(slug: string, dish: Dish): Option[] {
  const id = `${slug}/${slugify(dish.name)}`;
  if (typeof dish.price === 'number') return [{ key: id, label: '', price: dish.price }];
  const out: Option[] = [];
  if (dish.prices?.montadito) out.push({ key: `${id}/montadito`, label: 'Montadito', price: dish.prices.montadito });
  if (dish.prices?.bocadillo) out.push({ key: `${id}/bocadillo`, label: 'Bocadillo', price: dish.prices.bocadillo });
  if (!out.length) out.push({ key: id, label: '', price: null });
  return out;
}

/** ¿Falta el dato de alérgenos, entero o de una parte del plato? */
export const lacksData = (dish: Dish) => !dish.allergens.length || !!dish.noData;
/** "Alérgenos: gluten, huevo" */
export const allergenText = (dish: Dish) => (dish.allergens.length
  ? `Alérgenos: ${dish.allergens.map((a) => allergenLabels[a].toLowerCase()).join(', ')}${dish.noData ? `. Sin datos ${dish.noData}: pregúntanos` : ''}`
  : 'Consulta alérgenos con el personal');

/** Texto por el que se encuentra un plato: nombre, descripción, categoría y formatos. */
export function searchText(category: CategoryData, dish: Dish): string {
  return normalize([dish.name, dish.description, dish.keywords, category.name, category.cardName, category.keywords, ...dishOptions(category.slug, dish).map((o) => o.label)].filter(Boolean).join(' '));
}

/** Todos los precios (numéricos) de un plato. */
export function dishPrices(dish: Dish): number[] {
  const list: (number | null | undefined)[] = [
    dish.price,
    dish.prices?.montadito,
    dish.prices?.bocadillo,
  ];
  return list.filter((p): p is number => typeof p === 'number');
}

/** Precio más bajo de una categoría, o `null` si no tiene precios en la web. */
export function minPrice(category: { dishes: Dish[] }): number | null {
  const all = category.dishes.flatMap(dishPrices);
  return all.length ? Math.min(...all) : null;
}

/** "3 platos" / "1 plato" */
export function dishCountLabel(category: { dishes: Dish[] }): string {
  const n = category.dishes.length;
  return n === 1 ? '1 plato' : `${n} platos`;
}

function joinNames(names: string[]): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
}

/** Descripción para Google generada desde los datos: 2-3 platos y el precio. */
function buildSeoDescription(category: CategoryData): string {
  const { dishes } = category;
  const from = minPrice(category), to = Math.max(...dishes.flatMap(dishPrices));
  if (category.byPhone || from === null) {
    return `${joinNames(dishes.map((d, i) => (i ? d.name.toLowerCase() : d.name)))} por encargo en Barracu, Fuenlabrada. Llámanos por teléfono para consultar el precio y hacer tu encargo.`;
  }
  const price = `${from === to ? '' : 'Desde '}${formatPrice(from)}, IVA incluido.`;
  if (dishes.length === 1) return `${dishes[0]!.name} en Barracu, Fuenlabrada. ${dishes[0]!.description} ${price}`;
  const first = dishes.slice(0, 3).map((d) => d.name);
  // Si los nombres ya llevan comas (combos), se separan con puntos para que se entiendan
  const names = first.some((x) => x.includes(',')) ? first.join(' · ') : dishes.length > 3 ? `${first.join(', ')} y más platos` : joinNames(first);
  return `${category.name} en Barracu, Fuenlabrada: ${names}. ${price}`;
}

/** Categorías en el orden del hub y de la navegación. */
export const categories: Category[] = categoryData.map((category) => ({
  ...category,
  seoTitle: `${category.name} en Fuenlabrada | Barracu`,
  seoDescription: buildSeoDescription(category),
}));

export const totalDishes = categories.reduce((sum, c) => sum + c.dishes.length, 0);

export function getCategory(slug: string): Category | undefined {
  return categories.find((c) => c.slug === slug);
}
