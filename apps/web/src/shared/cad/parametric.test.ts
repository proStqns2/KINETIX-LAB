import { describe, expect, it } from 'vitest';
import { bracketSource, DEFAULT_BRACKET_PARAMETERS } from './parametric';
import { parseScadModel } from './scad';

describe('générateur paramétrique du bâti', () => {
  it('produit les huit primitives attendues avec les dimensions demandées', () => {
    const source = bracketSource({ width: 100, height: 80, depth: 60 });
    const model = parseScadModel(source);

    expect(model.parts).toHaveLength(8);
    expect(model.parts[0]?.dimensions?.width).toBe(100);
    expect(model.parts[0]?.dimensions?.depth).toBe(60);
    expect(source).toContain('100');
  });

  it('conserve un source valide avec les dimensions par défaut', () => {
    expect(parseScadModel(bracketSource(DEFAULT_BRACKET_PARAMETERS)).parts).toHaveLength(8);
  });

  it.each([
    { width: 0, height: 60, depth: 50 },
    { width: 80, height: Number.NaN, depth: 50 },
    { width: 80, height: 60, depth: -1 },
  ])('refuse les dimensions invalides : %o', (parameters) => {
    expect(() => bracketSource(parameters)).toThrow(/strictement positif/);
  });
});
