import { describe, expect, it } from 'vitest';
import { CAD_PRESETS } from './presets';
import { parseScadModel } from './scad';

describe('presets OpenCAD exécutables', () => {
  it.each(CAD_PRESETS.map((preset) => [preset.id, preset] as const))(
    '%s produit un modèle valide et documenté',
    (_id, preset) => {
      const model = parseScadModel(preset.source);
      expect(model.parts.length).toBeGreaterThan(0);
      expect(preset.license.length).toBeGreaterThan(0);
      if ('note' in preset) expect(preset.note).toContain('pas une validation');
    },
  );

  it('conserve les trois familles de sources demandées', () => {
    expect(CAD_PRESETS.map((preset) => preset.id)).toEqual([
      'engineering-bracket',
      'build123d-faces',
      'threads-scad-rod',
    ]);
  });
});
