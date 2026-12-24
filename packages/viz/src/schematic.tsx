import {
  equivalenceClasses,
  JOINTS,
  type Joint,
  type MechanismDef,
  type P2,
  type Params,
} from '@kinetix/domain-kinematics';
import { solidColor } from '@kinetix/tokens';
import { type Ref, useMemo } from 'react';
import { type LabelSpec, offsetAt, placeLabels } from './labels';
import { fitView, type Size, samplePoses } from './layout';
import { SceneShape } from './symbols';

export type LabelMode = 'full' | 'short' | 'none';

export const jointLabel = (j: Joint): string => j.name ?? JOINTS[j.type].label;

export interface SchematicProps extends Size {
  def: MechanismDef;
  params: Params;
  q: number;
  labels?: LabelMode;
  padding?: number;
  svgRef?: Ref<SVGSVGElement>;
  /** Description lue par les lecteurs d'écran. */
  title: string;
}

/** Rendu déterministe du schéma cinématique : même modèle, même pose → même dessin. */
export function KinematicSchematic({
  def,
  params,
  q,
  width,
  height,
  labels = 'full',
  padding = 64,
  svgRef,
  title,
}: SchematicProps) {
  const poses = useMemo(() => samplePoses(def, params), [def, params]);
  const view = useMemo(() => fitView(poses, { width, height }, padding), [poses, width, height, padding]);
  const specs = useMemo<LabelSpec[]>(() => {
    if (labels === 'none') return [];
    const joints = poses[0]?.joints ?? [];
    return joints.map((j) => ({ joint: j.id, text: labels === 'full' ? `${j.id} ${jointLabel(j)}` : j.id }));
  }, [poses, labels]);
  const driver = def.driver(params);
  const tracks = useMemo(
    () => placeLabels(poses, view, specs, driver.periodic),
    [poses, view, specs, driver.periodic],
  );
  const progress = driver.max > driver.min ? (q - driver.min) / (driver.max - driver.min) : 0;

  const state = def.at(params, q);
  const classColors = new Map(equivalenceClasses(state).map((group, i) => [group.id, solidColor(i)]));
  const colors = new Map(
    state.bodies.map((body) => [body.id, classColors.get(body.classId ?? body.id) ?? solidColor(0)]),
  );
  const types = new Map(state.joints.map((j) => [j.id, j.type]));
  const anchors = new Map<string, P2>();
  for (const e of state.scene) if ('joint' in e) anchors.set(e.joint, view.project(e.at));

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-label={title}
    >
      {state.scene.map((element, i) => (
        <SceneShape
          // biome-ignore lint/suspicious/noArrayIndexKey: la scène garde le même ordre à chaque pose
          key={i}
          element={element}
          view={view}
          color={('body' in element && colors.get(element.body)) || 'var(--k-ink)'}
          jointType={('joint' in element && types.get(element.joint)) || ''}
        />
      ))}
      {specs.map(({ joint, text }) => {
        const at = anchors.get(joint);
        const track = tracks[joint];
        if (!at || !track) return null;
        const offset = offsetAt(track, progress);
        const [letter, ...name] = text.split(' ');
        return (
          <text
            key={joint}
            data-label={joint}
            x={at[0] + offset[0]}
            y={at[1] + offset[1]}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={12}
            fontFamily="var(--font-sans)"
            fill="var(--k-ink-muted)"
            stroke="var(--k-surface)"
            strokeWidth={4}
            paintOrder="stroke"
          >
            <tspan fontWeight={700} fill="var(--k-ink)">
              {letter}
            </tspan>
            {name.length > 0 && ` ${name.join(' ')}`}
          </text>
        );
      })}
    </svg>
  );
}
