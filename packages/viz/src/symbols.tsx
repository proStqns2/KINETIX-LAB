import type { P2, SceneElement } from '@kinetix/domain-kinematics';
import { SYMBOL, type View } from './layout';

const INK = 'var(--k-ink)';
const FRAME = 'var(--k-solid-0)';
const FILL = 'var(--k-surface)';

const path = (points: P2[], closed?: boolean): string =>
  `M${points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}${closed ? 'Z' : ''}`;

/** Hachures du bâti, sous un trait horizontal de largeur `w` centré en (0, 0). */
function Hatch({ w }: { w: number }) {
  const ticks = Array.from({ length: Math.floor(w / 7) }, (_, i) => -w / 2 + 7 * (i + 1));
  return (
    <g stroke={FRAME} strokeWidth={1.5} fill="none">
      <path d={`M${-w / 2} 0H${w / 2}`} strokeWidth={2} />
      {ticks.map((x) => (
        <path key={x} d={`M${x} 0l-6 7`} />
      ))}
    </g>
  );
}

function Disc({ e, view, color }: { e: Extract<SceneElement, { kind: 'disc' }>; view: View; color: string }) {
  const [cx, cy] = view.project(e.center);
  const r = e.radius * view.scale;
  const teeth = e.teeth ?? 0;
  const isGear = teeth > 6;
  const inward = e.body === 'bati';
  const marks = Array.from({ length: isGear ? teeth : 0 }, (_, i) => {
    const a = (-(e.angle + (360 * i) / teeth) * Math.PI) / 180;
    const [r0, r1] = inward ? [r - 3, r + 5] : [r - 4, r + 3];
    return `M${(cx + r0 * Math.cos(a)).toFixed(2)} ${(cy + r0 * Math.sin(a)).toFixed(2)}L${(cx + r1 * Math.cos(a)).toFixed(2)} ${(cy + r1 * Math.sin(a)).toFixed(2)}`;
  });
  const a0 = (-e.angle * Math.PI) / 180;
  return (
    <g stroke={color} fill="none">
      <circle
        cx={cx}
        cy={cy}
        r={r}
        strokeWidth={isGear ? 1.5 : 3}
        fill={color}
        fillOpacity={inward ? 0 : 0.07}
      />
      {isGear && <path d={marks.join('')} strokeWidth={2} />}
      {/* Repère de rotation */}
      {!inward && (
        <circle
          cx={cx + (r - 11) * Math.cos(a0)}
          cy={cy + (r - 11) * Math.sin(a0)}
          r={3}
          fill={color}
          stroke="none"
        />
      )}
    </g>
  );
}

function Pivot({ at, ground }: { at: P2; ground?: number | undefined }) {
  const r = SYMBOL.pivot;
  return (
    <g transform={`translate(${at[0].toFixed(2)} ${at[1].toFixed(2)})`}>
      {ground !== undefined && (
        <g>
          <path d="M-4 6L-11 20M4 6L11 20" stroke={FRAME} strokeWidth={2} />
          <g transform="translate(0 20)">
            <Hatch w={36} />
          </g>
        </g>
      )}
      <circle r={r} fill={FILL} stroke={INK} strokeWidth={2.5} />
    </g>
  );
}

/** Symboles vus dans le plan de leur axe : manchon, palier, écrou. */
function Sleeve({ e, at, type }: { e: SleeveElement; at: P2; type: string }) {
  const shaft = e.kind === 'shaft';
  const [w, h] = shaft ? [SYMBOL.shaftW, SYMBOL.shaftH] : [SYMBOL.sliderW, SYMBOL.sliderH];
  const ground = 'ground' in e && e.ground;
  const helix = Array.from(
    { length: 5 },
    (_, i) => `L${-w + (2 * w * (i + 0.5)) / 5} ${i % 2 ? h - 3 : 3 - h}`,
  );
  return (
    <g transform={`translate(${at[0].toFixed(2)} ${at[1].toFixed(2)}) rotate(${-e.angle})`}>
      <rect
        x={-w}
        y={-h}
        width={2 * w}
        height={2 * h}
        fill={FILL}
        stroke={ground ? FRAME : INK}
        strokeWidth={2.5}
      />
      {e.kind === 'screw' && (
        <path d={`M${-w} 0${helix.join('')}L${w} 0`} stroke={INK} strokeWidth={2} fill="none" />
      )}
      {(shaft || type === 'pivot-glissant') && <path d={`M${-w} 0H${w}`} stroke={INK} strokeWidth={2} />}
      {shaft && <path d={`M${-w - 5} -7V7M${w + 5} -7V7`} stroke={INK} strokeWidth={2.5} />}
      {ground && (
        <g transform={`translate(0 ${h})`}>
          <Hatch w={2 * w} />
        </g>
      )}
    </g>
  );
}
type SleeveElement = Extract<SceneElement, { kind: 'slider' | 'shaft' | 'screw' }>;

function Contact({ at, angle }: { at: P2; angle: number }) {
  return (
    <g transform={`translate(${at[0].toFixed(2)} ${at[1].toFixed(2)}) rotate(${-angle})`}>
      <path d={`M0 ${-SYMBOL.contact}V${SYMBOL.contact}`} stroke={INK} strokeWidth={2} />
      <circle r={4} fill={INK} />
    </g>
  );
}

interface ElementProps {
  element: SceneElement;
  view: View;
  color: string;
  /** Type de liaison, pour distinguer glissière et pivot glissant. */
  jointType: string;
}

export function SceneShape({ element: e, view, color, jointType }: ElementProps) {
  switch (e.kind) {
    case 'bar':
      return (
        <path
          d={path(e.points.map(view.project), e.closed)}
          stroke={color}
          strokeWidth={e.body === 'bati' ? 3 : 5}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill={e.closed ? color : 'none'}
          fillOpacity={0.1}
        />
      );
    case 'outline':
      return (
        <path d={path(e.points.map(view.project), e.closed)} stroke={color} strokeWidth={2} fill="none" />
      );
    case 'trace':
      return (
        <path
          d={path(e.points.map(view.project), e.closed)}
          stroke="var(--k-line-strong)"
          strokeWidth={1.25}
          strokeDasharray="4 5"
          fill="none"
        />
      );
    case 'disc':
      return <Disc e={e} view={view} color={color} />;
    case 'pivot':
      return <Pivot at={view.project(e.at)} ground={e.ground} />;
    case 'contact':
      return <Contact at={view.project(e.at)} angle={e.angle} />;
    default:
      return <Sleeve e={e} at={view.project(e.at)} type={jointType} />;
  }
}
