import { describe, expect, it } from 'vitest';
import { loadKernel, MAX_SOLID_TRIANGLES } from './kernel';

const relative = (actual: number, expected: number) => Math.abs(actual - expected) / Math.abs(expected);

describe('noyau de solides CSG', () => {
  it('calcule des volumes réels et des opérations booléennes exactes', async () => {
    const kernel = await loadKernel();
    try {
      const cube = kernel.cube([20, 20, 20], true);
      const cylinder = kernel.cylinder({
        height: 40,
        radiusBottom: 6,
        radiusTop: 6,
        segments: 64,
        center: true,
      });
      expect(relative(kernel.volume(cube), 8000)).toBeLessThan(1e-6);
      expect(relative(kernel.volume(cylinder), Math.PI * 36 * 40)).toBeLessThan(2e-3);

      // Cube 20 − perçage Ø12 traversant : 8000 − π·36·20.
      const drilled = kernel.combine('difference', [cube, cylinder]);
      expect(relative(kernel.volume(drilled), 8000 - Math.PI * 36 * 20)).toBeLessThan(3e-3);
      // Un trou traversant crée un genre topologique de 1 : le maillage est bien étanche.
      expect(kernel.genus(drilled)).toBe(1);

      const mesh = kernel.toMesh(drilled);
      expect(mesh.triangles).toBeGreaterThan(100);
      expect(mesh.indices.length).toBe(mesh.triangles * 3);
      expect(mesh.positions.length % 3).toBe(0);
      expect(mesh.volumeMm3).toBeGreaterThan(0);
    } finally {
      kernel.release();
    }
  });

  it('intersecte deux solides et construit une enveloppe convexe', async () => {
    const kernel = await loadKernel();
    try {
      const left = kernel.cube([20, 20, 20], true);
      const right = kernel.transform(
        left === 0 ? left : kernel.cube([20, 20, 20], true),
        [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 10, 0, 0, 1],
      );
      const shared = kernel.combine('intersection', [left, right]);
      expect(relative(kernel.volume(shared), 4000)).toBeLessThan(1e-6);

      const merged = kernel.combine('union', [left, right]);
      expect(relative(kernel.volume(merged), 12000)).toBeLessThan(1e-6);

      const hull = kernel.hull([left, right]);
      // Enveloppe convexe de deux cubes décalés : 30 × 20 × 20.
      expect(relative(kernel.volume(hull), 12000)).toBeLessThan(1e-3);
    } finally {
      kernel.release();
    }
  });

  it('refuse les dimensions invalides et les poignées inconnues', async () => {
    const kernel = await loadKernel();
    try {
      expect(() => kernel.sphere(0, 16)).toThrow(/rayon/i);
      expect(() => kernel.cube([0, 1, 1], true)).toThrow(/positives/i);
      expect(() => kernel.volume(999_999)).toThrow(/introuvable/i);
    } finally {
      kernel.release();
    }
  });

  it('borne le nombre de triangles exportés', () => {
    expect(MAX_SOLID_TRIANGLES).toBeGreaterThan(1000);
  });
});
