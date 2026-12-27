import { describe, expect, it } from 'vitest';
import { CAD_PRESETS } from './presets';
import { buildScadModel, parseScadModel } from './scad';
import { projectModelThumbnail } from './thumbnail';

describe('miniatures de la galerie CAD', () => {
  it.each(CAD_PRESETS.map((preset) => [preset.id, preset] as const))(
    '%s produit des triangles projetés dans le cadre',
    async (_id, preset) => {
      const triangles = projectModelThumbnail(await buildScadModel(preset.source));
      expect(triangles.length).toBeGreaterThan(0);
      for (const triangle of triangles) {
        expect(triangle.points.split(' ').length).toBe(3);
        expect(triangle.color).toMatch(/^#[0-9a-f]{6}$/i);
      }
    },
  );

  it('retourne une miniature vide pour un modèle sans pièce visible', () => {
    const model = parseScadModel('color("red") cube([1, 1, 1], center = true);');
    const [part] = model.parts;
    if (!part) throw new Error('Le modèle de test doit contenir une pièce.');
    part.visible = false;
    expect(projectModelThumbnail(model)).toEqual([]);
  });
});
