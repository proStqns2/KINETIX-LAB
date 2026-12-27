import {
  JOINTS,
  type Joint,
  type JointType,
  type MechanismDef,
  type MechanismState,
  type P2,
  type SceneElement,
  type Vec3,
} from '@kinetix/domain-kinematics';
import { z } from 'zod';

const finite = z.number().finite();
const vec3 = z.tuple([finite, finite, finite]);
const jointTypes = Object.keys(JOINTS) as [JointType, ...JointType[]];

export const ProjectJointSchema = z
  .object({
    id: z.string().trim().min(1).max(48),
    type: z.enum(jointTypes),
    bodies: z.tuple([z.string().min(1), z.string().min(1)]),
    point: vec3,
    axis: vec3,
    line: z.optional(vec3),
    pitch: z.optional(z.number().finite().positive()),
    name: z.optional(z.string().max(80)),
  })
  .transform((value) => value as Joint);

export function parseProjectJointSet(input: unknown): Joint[] {
  return z.array(ProjectJointSchema).max(100).parse(input) as Joint[];
}

export function validateProjectJointSet(state: MechanismState, joints: readonly Joint[]): string | null {
  const ids = new Set<string>();
  const bodies = new Set(state.bodies.map((body) => body.id));
  for (const joint of joints) {
    if (ids.has(joint.id)) return `La liaison ${joint.id} est dupliquée.`;
    ids.add(joint.id);
    if (joint.bodies.some((body) => !bodies.has(body)))
      return `La liaison ${joint.id} désigne un solide inconnu.`;
    if (joint.bodies[0] === joint.bodies[1]) return `La liaison ${joint.id} relie un solide à lui-même.`;
    if (Math.hypot(...joint.axis) < 1e-9) return `La liaison ${joint.id} a un axe nul.`;
    if (joint.type === 'helicoidale' && !(joint.pitch && joint.pitch > 0)) {
      return `La liaison ${joint.id} doit définir un pas positif.`;
    }
  }
  return null;
}

const point2 = (point: Vec3): P2 => [point[0], point[1]];
const angleOf = (axis: Vec3): number => {
  if (Math.hypot(axis[0], axis[1]) < 1e-9) return 0;
  return (Math.atan2(axis[1], axis[0]) * 180) / Math.PI;
};

function symbolFor(joint: Joint, ground: boolean): SceneElement {
  const base = { joint: joint.id, at: point2(joint.point) };
  const angle = angleOf(joint.axis);
  switch (joint.type) {
    case 'pivot':
      return { kind: 'pivot', ...base, ...(ground ? { ground: -90 } : {}) };
    case 'glissiere':
      return { kind: 'slider', ...base, angle, ...(ground ? { ground: true } : {}) };
    case 'pivot-glissant':
      return { kind: 'shaft', ...base, angle, ...(ground ? { ground: true } : {}) };
    case 'helicoidale':
      return { kind: 'screw', ...base, angle };
    default:
      return { kind: 'contact', ...base, angle };
  }
}

/** Applique un ensemble complet de liaisons sans modifier la définition de bibliothèque. */
export function applyProjectJointSet(state: MechanismState, joints: readonly Joint[]): MechanismState {
  const byId = new Map(joints.map((joint) => [joint.id, joint]));
  const grounded = new Set(state.bodies.filter((body) => body.ground).map((body) => body.classId ?? body.id));
  const isGround = (id: string): boolean => {
    const body = state.bodies.find((item) => item.id === id);
    return body ? grounded.has(body.classId ?? body.id) : false;
  };
  const seen = new Set<string>();
  const scene = state.scene.flatMap((element): SceneElement[] => {
    if (!('joint' in element)) return [element];
    const joint = byId.get(element.joint);
    if (!joint || seen.has(joint.id)) return [];
    seen.add(joint.id);
    return [symbolFor(joint, joint.bodies.some(isGround))];
  });
  for (const joint of joints) {
    if (!seen.has(joint.id)) scene.push(symbolFor(joint, joint.bodies.some(isGround)));
  }
  return { ...state, joints: joints.map((joint) => ({ ...joint })), scene, outputs: [] };
}

/** Wrapper réutilisable par SI-Spark, les liaisons et les exports. */
export function withProjectJoints(def: MechanismDef, joints: readonly Joint[] | undefined): MechanismDef {
  if (!joints) return def;
  return {
    ...def,
    note: `${def.note ?? ''} Ensemble de liaisons éditable dans KinetixProject.`.trim(),
    at(params, q) {
      return applyProjectJointSet(def.at(params, q), joints);
    },
  };
}

export function jointSetFromState(state: MechanismState): Joint[] {
  return state.joints.map((joint) => ({
    ...joint,
    bodies: [...joint.bodies],
    point: [...joint.point],
    axis: [...joint.axis],
    ...(joint.line ? { line: [...joint.line] } : {}),
  })) as Joint[];
}
