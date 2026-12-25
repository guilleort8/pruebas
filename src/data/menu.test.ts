import { describe, expect, it } from 'vitest';
import { asksAllergens, matcher, advice, priceLimit } from '../lib/search';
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

describe('buscador: como habla la gente', () => {
  it('entiende frases', () => {
    expect(find('para niños')).toEqual(find('niños'));
    expect(find('menú infantil')).toEqual(find('infantil'));
    expect(find('paella para 6')).toEqual(['Paella mixta']);
    expect(find('arroz')).toContain('Paella mixta');
    expect(find('menu del dia')).toEqual([]);
    expect(find('pescado')).toEqual(expect.arrayContaining(['Tostajo de atún', 'Tostajo ahumado', 'Tostajo matrimonio', 'Fritura de pescado']));
  });
  it('entiende inglés de turista', () => {
    expect(find('tuna')).toContain('Tostajo de atún');
    expect(find('croquettes')).toContain('Croquetas de jamón');
    expect(find('french fries')).toContain('Patatas bravas');
    expect(find('pork')).toEqual(expect.arrayContaining(['Oreja a la plancha', 'Bocadillo de panceta', 'Bocadillo de beicon']));
    for (const q of ['nuts', 'lactose free', 'allergy', 'sin harina', 'trazas']) expect(asksAllergens(q)).toBe(true);
  });
  it('entiende hasta cuánto se quiere gastar', () => {
    expect([priceLimit('menos de 12'), priceLimit('12 euros'), priceLimit('hasta 10,50 €'), priceLimit('paella para 6'), priceLimit('bravas')]).toEqual([12, 12, 10.5, Infinity, Infinity]);
    expect(find('hamburguesas de menos de 10 euros')).toContain('Hamburguesa Junior');
    expect(advice('algo barato')).not.toBe('');
    expect(advice('vegetarian')).not.toBe('');
    expect(advice('bravas')).toBe('');
  });
});
