import type { ThermalAnalysis } from '@kinetix/science-core/thermal';

/**
 * Courbe de température dans la paroi : échantillons calculés, couche par couche.
 * Aucune température n'est définie en dur dans le composant.
 */
export function ThermalProfile({ analysis }: { analysis: ThermalAnalysis }) {
  const { spec, samples, layers } = analysis;
  const width = 720;
  const height = 260;
  const margin = { top: 24, right: 30, bottom: 44, left: 58 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;

  const temperatures = samples.map((sample) => sample.temperature);
  const [tMin, tMax] = [Math.min(...temperatures), Math.max(...temperatures)];
  const span = Math.max(tMax - tMin, 1e-9);
  const xToPixel = (x: number) =>
    margin.left + (x / spec.layers.reduce((sum, l) => sum + l.thickness, 0)) * plotWidth;
  const yToPixel = (temperature: number) => margin.top + ((temperature - tMin) / span) * plotHeight;

  const points = samples
    .map((sample) => `${xToPixel(sample.x).toFixed(2)},${yToPixel(sample.temperature).toFixed(2)}`)
    .join(' ');

  // Dégradés de couleur par couche, dérivés des températures de chaque couche.
  const gradientStops = layers.map((layer, index) => {
    const entry = analysis.drops.find((drop) => drop.label === layer.label);
    const start = analysis.insideSurfaceTemp - (entry?.drop ?? 0) * (index === 0 ? 0 : 1);
    const end = start - (entry?.drop ?? 0);
    const avg = (start + end) / 2;
    const ratio = (avg - tMin) / span;
    const hue = 210 - ratio * 210;
    const color = `hsl(${hue.toFixed(0)}, 70%, 55%)`;
    return { color, start, end, ratio };
  });

  return (
    <figure
      aria-label="Courbe de température traversant la paroi"
      className="overflow-hidden rounded-md border border-line bg-sunken"
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Température de ${analysis.insideSurfaceTemp.toFixed(2)} à ${analysis.outsideSurfaceTemp.toFixed(2)} degrés Celsius à travers la paroi`}
        className="w-full"
      >
        <defs>
          <linearGradient id="thermal-fill" x1="0" y1="0" x2="0" y2="1">
            {gradientStops.map((stop) => (
              <stop key={stop.color} offset={stop.ratio} stopColor={stop.color} stopOpacity={0.25} />
            ))}
          </linearGradient>
        </defs>
        {/* Bandes de couches */}
        {layers.map((layer, index) => {
          const startX =
            margin.left +
            (layers.slice(0, index).reduce((sum, l) => sum + l.thickness, 0) /
              spec.layers.reduce((sum, l) => sum + l.thickness, 0)) *
              plotWidth;
          const endX =
            margin.left +
            (layers.slice(0, index + 1).reduce((sum, l) => sum + l.thickness, 0) /
              spec.layers.reduce((sum, l) => sum + l.thickness, 0)) *
              plotWidth;
          return (
            <g key={layer.label}>
              <rect
                x={startX}
                y={margin.top}
                width={Math.max(endX - startX, 1)}
                height={plotHeight}
                fill="var(--k-surface)"
                opacity={0.4}
              />
              <text
                x={(startX + endX) / 2}
                y={height - 24}
                textAnchor="middle"
                fontSize={11}
                className="fill-ink-muted"
              >
                {layer.label}
              </text>
              <text
                x={(startX + endX) / 2}
                y={height - 11}
                textAnchor="middle"
                fontSize={10}
                className="fill-ink-faint"
              >
                {layer.thickness} m
              </text>
            </g>
          );
        })}
        <polyline points={points} fill="none" stroke="#f97316" strokeWidth={2.5} />
        <polygon
          points={`${margin.left},${yToPixel(samples[0]?.temperature ?? analysis.insideSurfaceTemp)} ${points} ${xToPixel(samples.at(-1)?.x ?? 0)},${margin.top + plotHeight} ${margin.left},${margin.top + plotHeight}`}
          fill="url(#thermal-fill)"
        />
        <line
          x1={margin.left}
          y1={margin.top}
          x2={margin.left}
          y2={margin.top + plotHeight}
          stroke="var(--k-line-strong)"
          strokeWidth={1}
        />
        <line
          x1={margin.left}
          y1={margin.top + plotHeight}
          x2={margin.left + plotWidth}
          y2={margin.top + plotHeight}
          stroke="var(--k-line-strong)"
          strokeWidth={1}
        />
        <text
          x={margin.left - 8}
          y={margin.top + plotHeight / 2}
          textAnchor="end"
          fontSize={12}
          className="fill-ink-muted"
        >
          {tMax.toFixed(1)} °C
        </text>
        <text
          x={margin.left - 8}
          y={margin.top + 6}
          textAnchor="end"
          fontSize={12}
          className="fill-ink-muted"
        >
          {tMin.toFixed(1)} °C
        </text>
        <text
          x={margin.left + plotWidth / 2}
          y={height - 2}
          textAnchor="middle"
          fontSize={12}
          className="fill-ink-muted"
        >
          Position depuis l’intérieur (m)
        </text>
      </svg>
      <figcaption className="bg-surface px-3 py-2 text-xs text-ink-muted">
        Flux : {analysis.flux.toExponential(3)} W · U = {analysis.uValue.toFixed(4)} W/(m²·K)
      </figcaption>
    </figure>
  );
}
