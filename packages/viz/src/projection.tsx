import {
  equivalenceClasses,
  type Joint,
  type MechanismDef,
  type Params,
  type Vec3,
} from '@kinetix/domain-kinematics';
import { solidColor } from '@kinetix/tokens';
import type { ReactNode, Ref } from 'react';
import type { LayerVisibility, ProjectionKind } from './layers';

interface ProjectionProps {
  def: MechanismDef;
  params: Params;
  q: number;
  width: number;
  height: number;
  projection: ProjectionKind;
  svgRef?: Ref<SVGSVGElement>;
  title: string;
  layers: LayerVisibility;
  /** Cartouche rendu par le stage pour éviter de charger le schéma complet dans ce chunk. */
  cartouche?: ReactNode;
}

interface ProjectedJoint {
  id: string;
  type: Joint['type'];
  bodies: readonly [string, string];
  point: readonly [number, number];
  axisStart: readonly [number, number];
  axisEnd: readonly [number, number];
}

const rawProjection = (point: Vec3, kind: ProjectionKind): readonly [number, number] => {
  const [x, y, z] = point;
  if (kind === 'face') return [x, y];
  if (kind === 'dessus') return [x, z];
  if (kind === 'droite') return [z, y];
  return [(x - z) * 0.866, (x + z) * 0.5 - y];
};

/** Projection orthographique/isométrique des centres et axes, pas une esquisse décorative. */
export function MechanismProjection({
  def,
  params,
  q,
  width,
  height,
  projection,
  svgRef,
  title,
  layers,
  cartouche,
}: ProjectionProps) {
  const state = def.at(params, q);
  const classes = equivalenceClasses(state);
  const classIndex = new Map(
    classes.flatMap((group, index) => group.members.map((member) => [member.id, index] as const)),
  );
  const coordinates = state.joints.flatMap((joint) => [joint.point, joint.axis]);
  const span = Math.max(1, ...coordinates.flatMap((point) => point.map((value) => Math.abs(value))));
  const axisLength = span * 0.16;
  const projected: ProjectedJoint[] = state.joints.map((joint) => {
    const axisLengthVector = Math.hypot(...joint.axis) || 1;
    const axis: Vec3 = [
      (joint.axis[0] / axisLengthVector) * axisLength,
      (joint.axis[1] / axisLengthVector) * axisLength,
      (joint.axis[2] / axisLengthVector) * axisLength,
    ];
    const start: Vec3 = [joint.point[0] - axis[0], joint.point[1] - axis[1], joint.point[2] - axis[2]];
    const end: Vec3 = [joint.point[0] + axis[0], joint.point[1] + axis[1], joint.point[2] + axis[2]];
    return {
      id: joint.id,
      type: joint.type,
      bodies: joint.bodies,
      point: rawProjection(joint.point, projection),
      axisStart: rawProjection(start, projection),
      axisEnd: rawProjection(end, projection),
    };
  });
  const allPoints = projected.flatMap((joint) => [joint.point, joint.axisStart, joint.axisEnd]);
  const xs = allPoints.map((point) => point[0]);
  const ys = allPoints.map((point) => point[1]);
  const minX = xs.length ? Math.min(...xs) : -1;
  const maxX = xs.length ? Math.max(...xs) : 1;
  const minY = ys.length ? Math.min(...ys) : -1;
  const maxY = ys.length ? Math.max(...ys) : 1;
  const padding = cartouche && layers.cartouche ? 92 : 48;
  const scale = Math.min(
    (width - padding * 2) / Math.max(1, maxX - minX),
    (height - padding * 2) / Math.max(1, maxY - minY),
  );
  const offsetX = width / 2 - ((minX + maxX) / 2) * scale;
  const offsetY = height / 2 - ((minY + maxY) / 2) * scale + (cartouche && layers.cartouche ? -20 : 0);
  const project = (point: readonly [number, number]): readonly [number, number] => [
    point[0] * scale + offsetX,
    point[1] * scale + offsetY,
  ];
  const edges: Array<{ key: string; from: ProjectedJoint; to: ProjectedJoint; body: string }> = [];
  const byBody = new Map<string, ProjectedJoint[]>();
  for (const joint of projected)
    for (const body of joint.bodies) {
      const list = byBody.get(body) ?? [];
      list.push(joint);
      byBody.set(body, list);
    }
  for (const [body, joints] of byBody)
    for (let index = 1; index < joints.length; index += 1) {
      const from = joints[index - 1];
      const to = joints[index];
      if (from && to) edges.push({ key: `${body}-${from.id}-${to.id}`, from, to, body });
    }
  const colorOf = (joint: ProjectedJoint): string => {
    if (!layers.classes) return 'var(--k-ink)';
    const body = state.bodies.find((item) => item.id === joint.bodies[0]);
    return solidColor(classIndex.get(body?.classId ?? body?.id ?? '') ?? 0);
  };
  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-label={title}
      data-projection={projection}
    >
      {layers.solides &&
        edges.map((edge) => {
          const [x1, y1] = project(edge.from.point);
          const [x2, y2] = project(edge.to.point);
          return (
            <line
              key={edge.key}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={colorOf(edge.from)}
              strokeWidth="3"
              strokeLinecap="round"
            />
          );
        })}
      {layers.axes &&
        projected.map((joint) => {
          const [x1, y1] = project(joint.axisStart);
          const [x2, y2] = project(joint.axisEnd);
          return (
            <line
              key={`axis-${joint.id}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="var(--k-line-strong)"
              strokeWidth="1.2"
              strokeDasharray="4 3"
            />
          );
        })}
      {layers.liaisons &&
        projected.map((joint) => {
          const [x, y] = project(joint.point);
          return (
            <g key={joint.id} data-joint={joint.id}>
              <circle cx={x} cy={y} r="6" fill="var(--k-surface)" stroke={colorOf(joint)} strokeWidth="2.5" />
              {layers.cotes && (
                <text x={x + 9} y={y - 8} fill="var(--k-ink)" fontSize="11" fontFamily="var(--font-sans)">
                  {joint.id} · {joint.type}
                </text>
              )}
            </g>
          );
        })}
      {layers.cartouche ? cartouche : null}
    </svg>
  );
}
