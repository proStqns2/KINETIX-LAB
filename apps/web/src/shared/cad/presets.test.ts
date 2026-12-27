import { describe, expect, it } from 'vitest';
import { CAD_PRESETS } from './presets';
import { buildScadModel } from './scad';

describe('presets OpenCAD exécutables', () => {
  it.each(CAD_PRESETS.map((preset) => [preset.id, preset] as const))(
    '%s produit un modèle valide et documenté',
    async (_id, preset) => {
      const model = await buildScadModel(preset.source);
      expect(model.parts.length).toBeGreaterThan(0);
      expect(preset.license.length).toBeGreaterThan(0);
      if ('note' in preset) expect(preset.note).toContain('pas une validation');
    },
  );

  it('conserve les familles de sources demandées et un preset CSG réel', () => {
    expect(CAD_PRESETS.map((preset) => preset.id)).toEqual([
      'engineering-bracket',
      'build123d-faces',
      'threads-scad-rod',
      'machined-plate-csg',
    ]);
  });
});
