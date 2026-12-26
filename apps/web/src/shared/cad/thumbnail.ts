import { modelTriangles } from './geometry';
import type { CadModel, Vec3 } from './model';

export interface ThumbnailTriangle {
  partId: string;
  color: string;
  points: string;
  depth: number;
}

interface ProjectedPoint extends Vec3 {
  depth: number;
}

/**
 * Projection isométrique légère pour les cartes de la galerie.
 * Elle utilise les mêmes triangles que le viewport et les exports, mais sans
 * créer de contexte WebGL supplémentaire dans le navigateur.
 */
export function projectModelThumbnail(model: CadModel, width = 320, height = 180): ThumbnailTriangle[] {
  const raw: Array<{ partId: string; color: string; points: ProjectedPoint[]; depth: number }> = [];
  for (const { part, triangles } of modelTriangles(model)) {
    for (const triangle of triangles) {
      const points = triangle.map((point) => {
        const [x = 0, y = 0, z = 0] = point;
        return [(x - z) * 0.866, (x + z) * 0.5 - y, 0] as ProjectedPoint;
      });
      raw.push({
        partId: part.id,
        color: part.color,
        points,
        depth:
          triangle.reduce((sum, point) => sum + (point[0] ?? 0) + (point[2] ?? 0) - (point[1] ?? 0), 0) / 3,
      });
    }
  }

  const flatPoints = raw.flatMap((item) => item.points);
  const xs = flatPoints.map((point) => point[0] ?? 0);
  const ys = flatPoints.map((point) => point[1] ?? 0);
  const minX = xs.length ? Math.min(...xs) : -1;
  const maxX = xs.length ? Math.max(...xs) : 1;
  const minY = ys.length ? Math.min(...ys) : -1;
  const maxY = ys.length ? Math.max(...ys) : 1;
  const padding = 12;
  const scale = Math.min(
    (width - padding * 2) / Math.max(1, maxX - minX),
    (height - padding * 2) / Math.max(1, maxY - minY),
  );
  const offsetX = width / 2 - ((minX + maxX) / 2) * scale;
  const offsetY = height / 2 - ((minY + maxY) / 2) * scale;

  return raw
    .map((item) => ({
      partId: item.partId,
      color: item.color,
      depth: item.depth,
      points: item.points
        .map((point) => {
          const x = (point[0] ?? 0) * scale + offsetX;
          const y = (point[1] ?? 0) * scale + offsetY;
          return `${x.toFixed(2)},${y.toFixed(2)}`;
        })
        .join(' '),
    }))
    .sort((a, b) => a.depth - b.depth);
}
