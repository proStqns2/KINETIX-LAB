import { type Mechanism, normalizeMechanism } from '@kinetix/domain-kinematics';
import { solidColor } from '@kinetix/tokens';
import type { Ref } from 'react';
import type { Size } from './layout';
import { jointLabel } from './schematic';

interface GraphProps extends Size {
  mechanism: Mechanism;
  svgRef?: Ref<SVGSVGElement>;
  title: string;
}

/** Graphe des liaisons : une classe d'équivalence par sommet, une liaison par arc. */
export function JointGraph({ mechanism, width, height, svgRef, title }: GraphProps) {
  const { bodies, joints } = normalizeMechanism(mechanism);
  const rx = Math.max(60, width / 2 - 110);
  const ry = Math.max(60, height / 2 - 60);
  const position = new Map(
    bodies.map((b, i) => {
      const a = (2 * Math.PI * i) / bodies.length + Math.PI / 2 + (bodies.length === 2 ? Math.PI / 2 : 0);
      return [b.id, [width / 2 + rx * Math.cos(a), height / 2 + ry * Math.sin(a)] as const];
    }),
  );
  const seen = new Map<string, number>();

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-label={title}
    >
      {joints.map((j) => {
        const [a, b] = j.bodies.map((id) => position.get(id)) as [
          readonly [number, number],
          readonly [number, number],
        ];
        const key = [...j.bodies].sort().join('|');
        const rankInPair = seen.get(key) ?? 0;
        seen.set(key, rankInPair + 1);
        const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
        const length = Math.hypot(dx, dy) || 1;
        const bend = rankInPair === 0 ? 0 : 46 * rankInPair * (rankInPair % 2 ? 1 : -1);
        const [cx, cy] = [
          (a[0] + b[0]) / 2 - (dy / length) * bend * 2,
          (a[1] + b[1]) / 2 + (dx / length) * bend * 2,
        ];
        const [lx, ly] = [(a[0] + b[0] + 2 * cx) / 4, (a[1] + b[1] + 2 * cy) / 4];
        return (
          <g key={j.id}>
            <path
              d={`M${a[0]} ${a[1]}Q${cx} ${cy} ${b[0]} ${b[1]}`}
              fill="none"
              stroke="var(--k-line-strong)"
              strokeWidth={2}
            />
            <text
              x={lx}
              y={ly}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={12}
              fontFamily="var(--font-sans)"
              fill="var(--k-ink-muted)"
              stroke="var(--k-surface)"
              strokeWidth={6}
              paintOrder="stroke"
            >
              <tspan fontWeight={700} fill="var(--k-ink)">
                {j.id}
              </tspan>{' '}
              {jointLabel(j)}
            </text>
          </g>
        );
      })}
      {bodies.map((b, i) => {
        const [x, y] = position.get(b.id) as readonly [number, number];
        const w = Math.max(64, b.name.length * 7.2 + 24);
        return (
          <g key={b.id} transform={`translate(${x} ${y})`}>
            <rect
              x={-w / 2}
              y={-17}
              width={w}
              height={34}
              rx={7}
              fill="var(--k-surface)"
              stroke={solidColor(i)}
              strokeWidth={2.5}
            />
            <text
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={13}
              fontWeight={600}
              fontFamily="var(--font-sans)"
              fill="var(--k-ink)"
            >
              {b.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
