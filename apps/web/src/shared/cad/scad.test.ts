import { describe, expect, it } from 'vitest';
import { parseScadModel } from './scad';
import { OPENSCAD_EXAMPLE } from './scad-examples';

describe('sous-ensemble OpenSCAD sûr', () => {
  it('convertit les primitives, les variables et les transformations imbriquées', () => {
    const model = parseScadModel(`
      width = 10;
      translate([10, 0, 0]) {
        rotate([0, 0, 90]) translate([1, 0, 0]) {
          color("red") cube([width, 4, 2], center = true);
        }
      }
    `);
    expect(model.parts).toHaveLength(1);
    const part = model.parts[0];
    expect(part?.kind).toBe('box');
    expect(part?.position[0]).toBeCloseTo(10);
    expect(part?.position[1]).toBeCloseTo(1);
    expect(part?.color).toBe('#ff0000');
    expect(part?.dimensions?.width).toBe(10);
  });

  it('charge l’exemple adapté avec union, couleur et cylindre nommé', () => {
    const model = parseScadModel(OPENSCAD_EXAMPLE);
    expect(model.parts).toHaveLength(3);
    expect(model.parts.map((part) => part.kind)).toEqual(['box', 'sphere', 'cylinder']);
    expect(model.parts[2]?.rotation[0]).toBeCloseTo(Math.PI / 2);
  });

  it('ignore echo sans exécuter de fonction', () => {
    const model = parseScadModel('echo(version=version()); sphere(2, center=true);');
    expect(model.parts).toHaveLength(1);
    expect(model.parts[0]?.position).toEqual([0, 0, 0]);
  });

  it('refuse les booléens CSG et le code arbitraire au lieu de les simuler', () => {
    expect(() => parseScadModel('difference() { cube(1); sphere(1); }')).toThrow(/difference/);
    expect(() => parseScadModel('import("pièce.stl");')).toThrow(/import/);
    expect(() => parseScadModel('for (i = [1:3]) cube(1);')).toThrow();
  });

  it('refuse les dimensions invalides', () => {
    expect(() => parseScadModel('cube([-1, 2, 3]);')).toThrow();
    expect(() => parseScadModel('cylinder(h=2, r1=1, r2=2);')).toThrow(/conique/);
  });
});
