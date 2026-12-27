import { modelTriangles } from './geometry';
import type { CadModel, Vec3 } from './model';

export const RENDER_VIEW_SIZE = 4.8;

/**
 * Calcule un cadrage de rendu sans modifier le modèle CAO. Les dimensions et les
 * exports restent en millimètres ; seule la scène Three.js est normalisée.
 */
export function renderFrame(model: CadModel, exploded: boolean): { center: Vec3; scale: number } {
  const meshes = modelTriangles(model, exploded);
  const min: Vec3 = [Infinity, Infinity, Infinity];
  const max: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (const { triangles } of meshes) {
    for (const triangle of triangles) {
      for (const point of triangle) {
        for (let axis = 0; axis < 3; axis += 1) {
          const value = point[axis];
          if (value === undefined) continue;
          min[axis] = Math.min(min[axis] ?? Infinity, value);
          max[axis] = Math.max(max[axis] ?? -Infinity, value);
        }
      }
    }
  }
  if (!meshes.length || !min.every(Number.isFinite) || !max.every(Number.isFinite)) {
    return { center: [0, 0, 0], scale: 1 };
  }
  const size = max.map((value, axis) => value - (min[axis] ?? 0));
  const largest = Math.max(...size);
  return {
    center: min.map((value, axis) => (value + (max[axis] ?? value)) / 2) as Vec3,
    scale: largest > 0 ? RENDER_VIEW_SIZE / largest : 1,
  };
}
