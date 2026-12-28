import type { BeamAnalysis } from '@kinetix/science-core/rdm';

/**
 * Représentation SVG de la poutre : appuis, charge, flèche calculée.
 * Tout est dérivé de l'analyse ; aucune valeur n'est fixée en dur.
 */
export function BeamProfile({ analysis }: { analysis: BeamAnalysis }) {
  const { spec, samples } = analysis;
  const width = 720;
  const height = 260;
  const margin = { top: 34, right: 30, bottom: 40, left: 30 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;

  const xToPixel = (x: number) => margin.left + (x / spec.length) * plotWidth;
  const deflectionMax = Math.max(...samples.map((sample) => Math.abs(sample.deflection)), 1e-15);
  // La flèche est amplifiée pour être visible sans changer les données.
  const amplified = deflectionMax * 0.35;
  const yToPixel = (deflection: number) =>
    margin.top + plotHeight / 2 + (deflection / deflectionMax) * amplified;

  const undeformed = [
    { x: 0, y: margin.top + plotHeight / 2 },
    { x: spec.length, y: margin.top + plotHeight / 2 },
  ];
  const deformedPath = samples
    .map(
      (sample, index) =>
        `${index === 0 ? 'M' : 'L'}${xToPixel(sample.x).toFixed(2)},${yToPixel(sample.deflection).toFixed(2)}`,
    )
    .join(' ');

  const loadX = spec.load === 'point' ? spec.length : spec.length / 2;
  const loadY = margin.top + plotHeight / 2;

  return (
    <figure
      aria-label="Profil de la poutre et de sa déformation"
      className="overflow-hidden rounded-md border border-line bg-sunken"
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Poutre de ${spec.length} m, flèche maximale de ${analysis.maxDeflection} mètre`}
        className="w-full"
      >
        <line
          x1={margin.left}
          y1={margin.top + plotHeight / 2}
          x2={margin.left + plotWidth}
          y2={margin.top + plotHeight / 2}
          stroke="var(--k-line-strong)"
          strokeWidth={1}
          strokeDasharray="5 4"
        />
        <polyline
          points={undeformed.map((point) => `${xToPixel(point.x)},${point.y}`).join(' ')}
          fill="none"
          stroke="var(--k-ink-faint)"
          strokeWidth={1}
          strokeDasharray="3 3"
        />
        <path d={deformedPath} fill="none" stroke="#38bdf8" strokeWidth={2.5} />
        {spec.support === 'console' ? (
          <>
            <rect
              x={margin.left - 12}
              y={margin.top + plotHeight / 2 - 26}
              width={12}
              height={52}
              fill="var(--k-ink-faint)"
              opacity={0.55}
            />
            {Array.from({ length: 7 }, (_, index) => {
              const y = margin.top + plotHeight / 2 - 26 + index * 7.5;
              return (
                <line
                  key={`hatch-${y}`}
                  x1={margin.left - 12}
                  y1={y}
                  x2={margin.left - 2}
                  y2={y + 6}
                  stroke="var(--k-ink-faint)"
                  strokeWidth={1}
                  opacity={0.55}
                />
              );
            })}
          </>
        ) : (
          <>
            <polygon
              points={`${margin.left - 10},${margin.top + plotHeight / 2} ${margin.left},${margin.top + plotHeight / 2 - 8} ${margin.left},${margin.top + plotHeight / 2 + 8}`}
              fill="var(--k-ink-faint)"
              opacity={0.6}
            />
            <polygon
              points={`${margin.left + plotWidth + 10},${margin.top + plotHeight / 2} ${margin.left + plotWidth},${margin.top + plotHeight / 2 - 8} ${margin.left + plotWidth},${margin.top + plotHeight / 2 + 8}`}
              fill="var(--k-ink-faint)"
              opacity={0.6}
            />
          </>
        )}
        {spec.load === 'point' ? (
          <g>
            <line
              x1={xToPixel(loadX)}
              y1={margin.top}
              x2={xToPixel(loadX)}
              y2={loadY - 12}
              stroke="#f59e0b"
              strokeWidth={2}
            />
            <polygon
              points={`${xToPixel(loadX)},${margin.top} ${xToPixel(loadX) - 7},${margin.top + 12} ${xToPixel(loadX) + 7},${margin.top + 12}`}
              fill="#f59e0b"
            />
          </g>
        ) : (
          <g>
            {Array.from({ length: 9 }, (_, index) => {
              const x = margin.left + (index * plotWidth) / 8;
              return (
                <g key={`load-${x}`}>
                  <line
                    x1={x}
                    y1={margin.top + 4}
                    x2={x}
                    y2={margin.top + 14}
                    stroke="#f59e0b"
                    strokeWidth={2}
                  />
                  <polygon
                    points={`${x},${margin.top} ${x - 5},${margin.top + 11} ${x + 5},${margin.top + 11}`}
                    fill="#f59e0b"
                  />
                </g>
              );
            })}
          </g>
        )}
        <text
          x={margin.left + plotWidth / 2}
          y={height - 12}
          textAnchor="middle"
          className="fill-ink-muted"
          fontSize={13}
        >
          x = 0 … {spec.length} m · flèche amplifiée ×0,35 pour la visibilité
        </text>
      </svg>
      <figcaption className="bg-surface px-3 py-2 text-xs text-ink-muted">
        Appui {spec.support === 'console' ? 'encastré' : 'simplement appuyé'} ·{' '}
        {spec.load === 'point'
          ? `charge concentrée F = ${spec.loadValue} N`
          : `charge répartie q = ${spec.loadValue} N/m`}
      </figcaption>
    </figure>
  );
}
