import { useId } from 'react';

export interface PlotPoint {
  x: number;
  y: number;
}

export interface PlotSeries {
  label: string;
  color: string;
  points: readonly PlotPoint[];
}

interface SvgPlotProps {
  series: readonly PlotSeries[];
  xLabel: string;
  yLabel: string;
  ariaLabel: string;
  logX?: boolean;
  height?: number;
}

const WIDTH = 720;
const HEIGHT = 280;
const MARGIN = { top: 18, right: 18, bottom: 46, left: 64 };

function tick(value: number): string {
  if (value === 0) return '0';
  const absolute = Math.abs(value);
  if (absolute >= 10000 || absolute < 0.001) return value.toExponential(1);
  return value.toPrecision(3).replace(/\.0+$|(\.\d*?)0+$/, '$1');
}

function domain(values: readonly number[]): [number, number] {
  const finite = values.filter(Number.isFinite);
  if (finite.length === 0) return [0, 1];
  let minimum = Math.min(...finite);
  let maximum = Math.max(...finite);
  if (minimum === maximum) {
    const padding = Math.max(1, Math.abs(minimum) * 0.1);
    minimum -= padding;
    maximum += padding;
  } else {
    const padding = (maximum - minimum) * 0.06;
    minimum -= padding;
    maximum += padding;
  }
  return [minimum, maximum];
}

/** Tracé SVG léger, sans bibliothèque de graphique ni donnée aléatoire. */
export function SvgPlot({ series, xLabel, yLabel, ariaLabel, logX = false, height = HEIGHT }: SvgPlotProps) {
  const titleId = useId();
  const points = series
    .flatMap((item) => item.points)
    .filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
  const xValues = points.map((point) => (logX ? Math.log(Math.max(point.x, 1e-12)) : point.x));
  const [xMin, xMax] = domain(xValues);
  const [yMin, yMax] = domain(points.map((point) => point.y));
  const plotWidth = WIDTH - MARGIN.left - MARGIN.right;
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const x = (value: number) => {
    const transformed = logX ? Math.log(Math.max(value, 1e-12)) : value;
    return MARGIN.left + ((transformed - xMin) / (xMax - xMin)) * plotWidth;
  };
  const y = (value: number) => MARGIN.top + ((yMax - value) / (yMax - yMin)) * plotHeight;
  const path = (item: PlotSeries) =>
    item.points
      .filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y) && (!logX || point.x > 0))
      .map((point, index) => `${index === 0 ? 'M' : 'L'} ${x(point.x).toFixed(2)} ${y(point.y).toFixed(2)}`)
      .join(' ');
  const grid = Array.from({ length: 5 }, (_, index) => index / 4);

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${height}`}
      className="block h-auto w-full overflow-hidden rounded-md border border-line bg-surface"
      role="img"
      aria-labelledby={titleId}
    >
      <title id={titleId}>{ariaLabel}</title>
      <rect width={WIDTH} height={HEIGHT} fill="var(--k-surface)" />
      {grid.map((ratio) => {
        const yPosition = MARGIN.top + ratio * plotHeight;
        const value = yMax - ratio * (yMax - yMin);
        return (
          <g key={`y-${ratio}`}>
            <line
              x1={MARGIN.left}
              x2={WIDTH - MARGIN.right}
              y1={yPosition}
              y2={yPosition}
              stroke="var(--k-line)"
              strokeWidth="1"
            />
            <text
              x={MARGIN.left - 8}
              y={yPosition + 4}
              textAnchor="end"
              fontSize="12"
              fill="var(--k-ink-muted)"
            >
              {tick(value)}
            </text>
          </g>
        );
      })}
      {grid.map((ratio) => {
        const xPosition = MARGIN.left + ratio * plotWidth;
        const raw = xMin + ratio * (xMax - xMin);
        const value = logX ? Math.exp(raw) : raw;
        return (
          <g key={`x-${ratio}`}>
            <line
              x1={xPosition}
              x2={xPosition}
              y1={MARGIN.top}
              y2={HEIGHT - MARGIN.bottom}
              stroke="var(--k-line)"
              strokeWidth="1"
            />
            <text
              x={xPosition}
              y={HEIGHT - MARGIN.bottom + 20}
              textAnchor="middle"
              fontSize="12"
              fill="var(--k-ink-muted)"
            >
              {tick(value)}
            </text>
          </g>
        );
      })}
      <text x={WIDTH / 2} y={HEIGHT - 5} textAnchor="middle" fontSize="12" fill="var(--k-ink-muted)">
        {xLabel}
      </text>
      <text x="14" y={MARGIN.top + 12} fontSize="12" fill="var(--k-ink-muted)">
        {yLabel}
      </text>
      {series.map((item, index) => (
        <g key={item.label}>
          <line
            x1={WIDTH - 190}
            x2={WIDTH - 172}
            y1={12 + index * 16}
            y2={12 + index * 16}
            stroke={item.color}
            strokeWidth="2"
          />
          <text x={WIDTH - 166} y={16 + index * 16} fontSize="10" fill="var(--k-ink-muted)">
            {item.label}
          </text>
        </g>
      ))}
      {series.map((item) => (
        <g key={item.label}>
          <path
            d={path(item)}
            fill="none"
            stroke={item.color}
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </g>
      ))}
      {points.length === 0 && (
        <text x={WIDTH / 2} y={HEIGHT / 2} textAnchor="middle" fontSize="14" fill="var(--k-ink-muted)">
          Aucune valeur finie à tracer.
        </text>
      )}
    </svg>
  );
}
