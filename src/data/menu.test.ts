import { describe, expect, it } from 'vitest';
import { asksAllergens, matcher } from '../lib/search';
import { allergenText, categories, lacksData, optionName, searchText } from './menu';

const dishes = categories.flatMap((c) => c.dishes.map((d) => ({ d, text: searchText(c, d) })));
const find = (q: string) => { const fits = matcher(q, dishes.map((x) => x.text)); return dishes.filter((x) => fits(x.text)).map((x) => x.d.name); };

describe('avisos de alérgenos', () => {
  it('un plato con una parte sin datos lo dice y cuenta como sin datos', () => {
    const d = { name: 'Combo', allergens: ['gluten' as const], noData: 'de las bravas' };
    expect(lacksData(d)).toBe(true);
    expect(allergenText(d)).toBe('Alérgenos: gluten. Sin datos de las bravas: pregúntanos');
  });
  it('un plato sin alérgenos apuntados nunca parece seguro', () => {
    for (const { d } of dishes) if (!d.allergens.length) { expect(lacksData(d)).toBe(true); expect(allergenText(d)).toMatch(/^Consulta alérgenos/); }
  });
});

describe('buscador', () => {
  it('encuentra con acentos, erratas, en inglés y para niños', () => {
    expect(find('jamon').length).toBeGreaterThan(0);
    expect(find('croqeta')).toContain('Croquetas de jamón');
    expect(find('burgers')).toContain('Hamburguesa Barracu');
    expect(find('niños')).toContain('Hamburguesa Junior');
    expect(find('pizza')).toEqual([]);
  });
  it('reconoce quien busca platos sin un alérgeno', () => {
    for (const q of ['sin gluten', 'sin crustáceos', 'sin frutos secos', 'celiaco']) expect(asksAllergens(q)).toBe(true);
    expect(asksAllergens('sin cebolla')).toBe(false);
  });
  it('un montadito no se llama bocadillo', () => expect(optionName('Bocadillo de lacón', 'Montadito')).toBe('Montadito de lacón'));
});
