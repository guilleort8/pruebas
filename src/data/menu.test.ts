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
  it('entiende otras formas de llamar a los platos', () => {
    expect(find('bacon')).toEqual(find('beicon'));
    expect(find('bacon').join()).not.toMatch(/lac[oó]n/i);
    expect(find('ham')).toEqual(expect.arrayContaining(['Croquetas de jamón', 'Hamburguesa Barracu']));
    expect(find('bocata de calamares')).toContain('Bocadillo de calamares');
    expect(find('papas bravas')).toContain('Patatas bravas');
    expect(find('cocretas')).toContain('Croquetas de jamón');
    expect(find('gambas')).toContain('Gambón a la plancha');
    expect(find('cazón en adobo')).toContain('Cazón adobado');
    expect(find('vino')).toEqual([]);
    expect(find('pescado').length).toBeGreaterThan(5);
  });
  it('reconoce quien busca platos sin un alérgeno', () => {
    for (const q of ['sin gluten', 'sin crustáceos', 'sin frutos secos', 'celiaco']) expect(asksAllergens(q)).toBe(true);
    expect(asksAllergens('sin cebolla')).toBe(false);
  });
  it('un montadito no se llama bocadillo', () => expect(optionName('Bocadillo de lacón', 'Montadito')).toBe('Montadito de lacón'));
});
