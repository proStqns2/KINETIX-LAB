import { describe, expect, it } from 'vitest';
import { DEFAULT_MODEL, modelCode, modelStats, parseCadModel } from './model';

describe('modèle CAO', () => {
  it('accepte et sérialise le modèle de démonstration', () => {
    const model = parseCadModel(DEFAULT_MODEL);
    expect(model.parts).toHaveLength(6);
    expect(parseCadModel(JSON.parse(modelCode(model)))).toEqual(model);
    expect(modelStats(model)).toEqual({ parts: 6, vertices: 660 });
  });

  it('refuse une couleur ou une transformation invalide', () => {
    const first = DEFAULT_MODEL.parts[0];
    if (!first) throw new Error('Modèle de démonstration incomplet');
    expect(() => parseCadModel({ ...DEFAULT_MODEL, parts: [{ ...first, color: 'rouge' }] })).toThrow();
    expect(() =>
      parseCadModel({ ...DEFAULT_MODEL, parts: [{ ...first, position: [0, Number.NaN, 0] }] }),
    ).toThrow();
    expect(() => parseCadModel({ ...DEFAULT_MODEL, parts: [{ ...first, roughness: 2 }] })).toThrow();
  });

  it('limite la taille d’un modèle importé', () => {
    const first = DEFAULT_MODEL.parts[0];
    if (!first) throw new Error('Modèle de démonstration incomplet');
    const parts = Array.from({ length: 61 }, (_, index) => ({ ...first, id: `piece-${index}` }));
    expect(() => parseCadModel({ name: 'Trop de pièces', parts })).toThrow();
  });
});
