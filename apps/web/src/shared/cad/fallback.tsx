import { useMemo } from 'react';
import { computeCadMetrics, modelTriangles } from './geometry';
import type { CadModel } from './model';

interface FallbackViewerProps {
  model: CadModel;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  wireframe: boolean;
  exploded: boolean;
  reason: string;
}

interface ProjectedTriangle {
  partId: string;
  color: string;
  name: string;
  points: string;
  depth: number;
}

/** Aperçu SVG isométrique calculé depuis les mêmes triangles que les exports. */
export function FallbackViewer({
  model,
  selectedId,
  onSelect,
  wireframe,
  exploded,
  reason,
}: FallbackViewerProps) {
  const meshes = useMemo(() => modelTriangles(model, exploded), [model, exploded]);
  const metrics = useMemo(() => computeCadMetrics(model, exploded), [model, exploded]);
  const projected = useMemo<ProjectedTriangle[]>(() => {
    const raw: ProjectedTriangle[] = [];
    for (const { part, triangles } of meshes) {
      for (const triangle of triangles) {
        const points = triangle.map(([x, y, z]) => [(x - z) * 0.866, (x + z) * 0.5 - y]);
        raw.push({
          partId: part.id,
          color: part.color,
          name: part.name,
          points: points.map((point) => point.join(',')).join(' '),
          depth:
            triangle.reduce((sum, point) => sum + (point[0] ?? 0) + (point[2] ?? 0) - (point[1] ?? 0), 0) / 3,
        });
      }
    }
    const xs = raw.flatMap((item) => item.points.split(' ').map((point) => Number(point.split(',')[0])));
    const ys = raw.flatMap((item) => item.points.split(' ').map((point) => Number(point.split(',')[1])));
    const minX = xs.length ? Math.min(...xs) : -1;
    const maxX = xs.length ? Math.max(...xs) : 1;
    const minY = ys.length ? Math.min(...ys) : -1;
    const maxY = ys.length ? Math.max(...ys) : 1;
    const scale = Math.min(700 / Math.max(1, maxX - minX), 390 / Math.max(1, maxY - minY));
    const offsetX = 400 - ((minX + maxX) / 2) * scale;
    const offsetY = 250 - ((minY + maxY) / 2) * scale;
    return raw
      .map((item) => ({
        ...item,
        points: item.points
          .split(' ')
          .map((point) => {
            const [x = 0, y = 0] = point.split(',').map(Number);
            return `${x * scale + offsetX},${y * scale + offsetY}`;
          })
          .join(' '),
      }))
      .sort((a, b) => a.depth - b.depth);
  }, [meshes]);

  return (
    <section
      className="flex h-full min-h-80 w-full flex-col overflow-hidden rounded-lg border border-line-strong bg-[#0b1220]"
      aria-label={`Aperçu 2D de ${model.name}`}
    >
      <p role="status" className="border-b border-line-strong bg-[#242b38] px-4 py-2 text-sm text-[#e9edf5]">
        WebGL indisponible : aperçu SVG/Canvas 2D isométrique interactif. {reason}
      </p>
      <svg
        viewBox="0 0 800 500"
        className="min-h-0 w-full flex-1"
        role="img"
        aria-label={`Modèle isométrique : ${metrics.triangles} triangles`}
      >
        <rect width="800" height="500" fill="#0b1220" />
        {projected.map((triangle) => (
          <a
            key={`${triangle.partId}-${triangle.points}-${triangle.depth}`}
            href={`#piece-${triangle.partId}`}
            aria-label={`Sélectionner ${triangle.name}`}
            onClick={(event) => {
              event.preventDefault();
              onSelect(triangle.partId);
            }}
            onDoubleClick={() => onSelect(null)}
          >
            <polygon
              data-part-id={triangle.partId}
              points={triangle.points}
              fill={wireframe ? 'none' : triangle.color}
              fillOpacity={triangle.partId === selectedId ? 0.85 : 0.48}
              stroke={triangle.partId === selectedId ? '#47622a' : '#a6b0c3'}
              strokeWidth={triangle.partId === selectedId ? 3 : 1}
            >
              <title>{triangle.name} — cliquer pour sélectionner</title>
            </polygon>
          </a>
        ))}
        {projected.length === 0 && (
          <text x="400" y="250" textAnchor="middle" fill="#a6b0c3">
            Aucune pièce visible
          </text>
        )}
      </svg>
      <p className="border-t border-line-strong px-4 py-2 text-xs text-[#a6b0c3]">
        Cliquez sur une face pour sélectionner une pièce · {metrics.triangles} triangles ·{' '}
        {metrics.volumeMm3.toFixed(2)} mm³
      </p>
    </section>
  );
}
