import type { Joint, MechanismDef, MechanismState, P2, SceneElement, Vec3 } from '@kinetix/domain-kinematics';
import { deg } from '@kinetix/domain-kinematics';
import type { MechanismSpec } from './contracts';

const vec = (v: number[]): Vec3 => [v[0] ?? 0, v[1] ?? 0, v[2] ?? 0];

function symbol(joint: Joint, grounded: boolean): SceneElement {
  const at: P2 = [joint.point[0], joint.point[1]];
  const [x, y] = joint.axis;
  const inPlane = Math.hypot(x, y) > 1e-6;
  const angle = inPlane ? deg(Math.atan2(y, x)) : 0;
  const base = { joint: joint.id, at };
  switch (joint.type) {
    case 'pivot':
      return inPlane
        ? { kind: 'shaft', ...base, angle, ground: grounded }
        : { kind: 'pivot', ...base, ...(grounded ? { ground: -90 } : {}) };
    case 'glissiere':
    case 'pivot-glissant':
      return { kind: 'slider', ...base, angle, ground: grounded };
    case 'helicoidale':
      return { kind: 'screw', ...base, angle };
    default:
      return { kind: 'contact', ...base, angle };
  }
}

/** Schéma générique : chaque solide relie les centres de ses liaisons, aux positions du modèle. */
function buildState(spec: MechanismSpec): MechanismState {
  const joints: Joint[] = spec.joints.map((j) => ({
    id: j.id,
    type: j.type,
    bodies: [j.a, j.b],
    point: vec(j.point),
    axis: vec(j.axis),
    ...(j.pitch ? { pitch: j.pitch } : {}),
  }));
  const groundBody = spec.bodies.find((b) => b.ground);
  const groundClass = groundBody ? (groundBody.classId ?? groundBody.id) : '';
  const isGround = (id: string): boolean => {
    const body = spec.bodies.find((b) => b.id === id);
    return body !== undefined && (body.classId ?? body.id) === groundClass;
  };
  const bars: SceneElement[] = spec.bodies.flatMap((body): SceneElement[] => {
    if (isGround(body.id)) return [];
    const points = joints.filter((j) => j.bodies.includes(body.id)).map((j): P2 => [j.point[0], j.point[1]]);
    return points.length < 2 ? [] : [{ kind: 'bar', body: body.id, points, closed: points.length > 2 }];
  });
  return {
    bodies: spec.bodies.map((body) => ({
      id: body.id,
      name: body.name,
      classId: body.classId,
      ground: body.ground,
    })),
    joints,
    scene: [...bars, ...joints.map((j) => symbol(j, j.bodies.some(isGround)))],
    outputs: [],
  };
}

/** Enveloppe un modèle d'IA dans la même interface que la bibliothèque. Pas de loi de mouvement. */
export function definitionFromSpec(spec: MechanismSpec): MechanismDef {
  const state = buildState(spec);
  return {
    id: 'modele-ia',
    name: spec.name,
    summary: spec.summary,
    aliases: [],
    space: spec.space,
    params: [],
    note: "Modèle proposé par l'IA : m et h sont recalculés ici, mais la fidélité à votre énoncé reste à relire. Pas d'animation, car aucune loi de mouvement n'est fournie.",
    driver: () => ({ symbol: '', label: '', unit: '', min: 0, max: 0, periodic: false, speed: 0 }),
    check: () => null,
    at: () => state,
    expected: { S: 0, L: 0, m: 0, h: 0 },
  };
}
