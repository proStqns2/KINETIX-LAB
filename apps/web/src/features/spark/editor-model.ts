import {
  JOINTS,
  type JointType,
  type MechanismDef,
  type P2,
  type SceneElement,
  type Vec3,
} from '@kinetix/domain-kinematics';
import * as z from 'zod/mini';

const JOINT_TYPE_VALUES = [
  'encastrement',
  'pivot',
  'glissiere',
  'helicoidale',
  'pivot-glissant',
  'spherique-doigt',
  'rotule',
  'appui-plan',
  'lineaire-annulaire',
  'lineaire-rectiligne',
  'ponctuelle',
] as const satisfies readonly JointType[];
const finiteNumber = z.number().check(z.gte(-Number.MAX_VALUE), z.lte(Number.MAX_VALUE));
const Vec3Schema = z.tuple([finiteNumber, finiteNumber, finiteNumber]);
const JointTypeSchema = z.enum(JOINT_TYPE_VALUES);
const OverrideSchema = z.strictObject({
  type: z.optional(JointTypeSchema),
  point: z.optional(Vec3Schema),
  axis: z.optional(Vec3Schema),
});
export const JointOverridesSchema = z.record(z.string(), OverrideSchema);
export interface JointOverride {
  type?: JointType;
  point?: Vec3;
  axis?: Vec3;
}
export type JointOverrides = Record<string, JointOverride>;

export function parseJointOverrides(input: unknown): JointOverrides {
  return JointOverridesSchema.parse(input) as JointOverrides;
}

const point2 = (point: Vec3 | undefined, fallback: P2): P2 => (point ? [point[0], point[1]] : fallback);
const angleOf = (axis: Vec3 | undefined, fallback: number): number => {
  if (!axis || Math.hypot(axis[0], axis[1]) < 1e-9) return fallback;
  return (Math.atan2(axis[1], axis[0]) * 180) / Math.PI;
};

function editedSymbol(element: SceneElement, override: JointOverride): SceneElement {
  if (!('joint' in element)) return element;
  const at = point2(override.point, element.at);
  const angle = angleOf(override.axis, 'angle' in element ? element.angle : 0);
  if (!override.type) return { ...element, at, angle } as SceneElement;
  const ground = 'ground' in element ? element.ground : undefined;
  const base = { joint: element.joint, at };
  switch (override.type) {
    case 'pivot':
      return {
        kind: 'pivot',
        ...base,
        ...(typeof ground === 'number' ? { ground } : ground === true ? { ground: -90 } : {}),
      };
    case 'glissiere':
      return { kind: 'slider', ...base, angle, ...(ground ? { ground: true } : {}) };
    case 'helicoidale':
      return { kind: 'screw', ...base, angle };
    case 'pivot-glissant':
      return { kind: 'shaft', ...base, angle, ...(ground ? { ground: true } : {}) };
    default:
      return { kind: 'contact', ...base, angle };
  }
}

/** Wrapper local : la définition de bibliothèque reste immuable. */
export function withJointOverrides(def: MechanismDef, input: unknown): MechanismDef {
  const overrides = parseJointOverrides(input);
  if (Object.keys(overrides).length === 0) return def;
  return {
    ...def,
    note: `${def.note ?? ''} Édition locale validée ; les sorties de loi de mouvement sont invalidées.`.trim(),
    at(params, q) {
      const state = def.at(params, q);
      const joints = state.joints.map((joint) => {
        const override = overrides[joint.id];
        if (!override) return joint;
        return {
          ...joint,
          ...(override.type ? { type: override.type } : {}),
          ...(override.point ? { point: override.point } : {}),
          ...(override.axis ? { axis: override.axis } : {}),
        };
      });
      const byId = new Map(joints.map((joint) => [joint.id, joint]));
      const scene = state.scene.map((element) => {
        if (!('joint' in element)) return element;
        const override = overrides[element.joint];
        const joint = byId.get(element.joint);
        return override && joint ? editedSymbol(element, override) : element;
      });
      return { ...state, joints, scene, outputs: [] };
    },
  };
}

export function jointTypeLabel(type: JointType): string {
  return JOINTS[type].label;
}

const STORAGE_PREFIX = 'kinetix-spark-iso:';

export function readJointOverrides(mechanismId: string): JointOverrides {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${mechanismId}`);
    return raw ? parseJointOverrides(JSON.parse(raw)) : {};
  } catch (error) {
    console.error('Édition ISO locale illisible ; réinitialisation.', error);
    return {};
  }
}

export function writeJointOverrides(mechanismId: string, overrides: JointOverrides): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(`${STORAGE_PREFIX}${mechanismId}`, JSON.stringify(overrides));
}
