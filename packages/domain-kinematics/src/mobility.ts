import { freedom, type Joint, planarFreedom } from './joints';
import { Matrix, rankFromSigma, svd } from './linalg';
import { norm, sub } from './vec';

export type Space = 'plan' | 'spatial';

export interface Body {
  id: string;
  name: string;
  /** Un seul solide est le bâti. */
  ground?: boolean;
}

export interface Mechanism {
  bodies: Body[];
  joints: Joint[];
}

export interface Mobility {
  space: Space;
  /** Nombre de classes d'équivalence, liaisons, cycles indépendants. */
  S: number;
  L: number;
  gamma: number;
  /** Inconnues cinématiques, équations de fermeture, rang du système. */
  Ic: number;
  Ec: number;
  rc: number;
  m: number;
  h: number;
  /** Formule de Grübler (plan) ou Kutzbach (spatial), sans calcul de rang. */
  grubler: number;
  dofs: { id: string; dof: number }[];
  /** Valeurs singulières normalisées : la preuve du rang. */
  sigma: number[];
}

/** Longueur caractéristique : la plus grande distance entre deux centres de liaison. */
function characteristicLength(joints: Joint[]): number {
  let max = 0;
  for (const a of joints) for (const b of joints) max = Math.max(max, norm(sub(a.point, b.point)));
  return max || 1;
}

/** Cycles fondamentaux : pour chaque liaison hors arbre couvrant, ses liaisons orientées. */
function fundamentalCycles(mechanism: Mechanism): { joint: number; sign: number }[][] {
  const root = mechanism.bodies.find((b) => b.ground)?.id ?? mechanism.bodies[0]?.id;
  if (!root) return [];
  const path = new Map<string, { joint: number; sign: number }[]>([[root, []]]);
  const tree = new Set<number>();
  const queue = [root];
  while (queue.length > 0) {
    const body = queue.shift() as string;
    mechanism.joints.forEach((j, i) => {
      if (tree.has(i) || !j.bodies.includes(body)) return;
      const [a, b] = j.bodies;
      const next = a === body ? b : a;
      if (path.has(next)) return;
      tree.add(i);
      const step = { joint: i, sign: a === body ? 1 : -1 };
      path.set(next, [...(path.get(body) ?? []), step]);
      queue.push(next);
    });
  }
  const orphan = mechanism.bodies.find((b) => !path.has(b.id));
  if (orphan) throw new Error(`Le solide « ${orphan.name} » n'est relié à aucun autre.`);

  return mechanism.joints.flatMap((j, i) => {
    if (tree.has(i)) return [];
    const [a, b] = j.bodies;
    const back = (path.get(b) ?? []).map((s) => ({ joint: s.joint, sign: -s.sign }));
    return [[...(path.get(a) ?? []), { joint: i, sign: 1 }, ...back]];
  });
}

/**
 * Mobilité et hyperstatisme par fermeture des torseurs cinématiques et rang numérique (SVD).
 * m = Ic − rc, h = Ec − rc. Le résultat vaut pour la configuration géométrique fournie.
 */
export function analyzeMobility(mechanism: Mechanism, space: Space): Mobility {
  const { bodies, joints } = mechanism;
  const length = characteristicLength(joints);
  const equations = space === 'plan' ? 3 : 6;
  const freedoms = joints.map((j) => (space === 'plan' ? planarFreedom(j, length) : freedom(j, length)));
  const offsets: number[] = [];
  let Ic = 0;
  for (const f of freedoms) {
    offsets.push(Ic);
    Ic += f.cols;
  }

  const cycles = fundamentalCycles(mechanism);
  const gamma = cycles.length;
  const Ec = equations * gamma;
  const system = new Matrix(Ec, Ic);
  cycles.forEach((cycle, k) => {
    for (const { joint, sign } of cycle) {
      const f = freedoms[joint] as Matrix;
      const offset = offsets[joint] as number;
      for (let c = 0; c < f.cols; c++) {
        for (let r = 0; r < equations; r++) {
          const row = k * equations + r;
          system.set(row, offset + c, system.get(row, offset + c) + sign * f.get(r, c));
        }
      }
    }
  });

  const raw = Ec === 0 || Ic === 0 ? [] : svd(system).sigma;
  const rc = rankFromSigma(raw);
  const max = raw[0] || 1;
  return {
    space,
    S: bodies.length,
    L: joints.length,
    gamma,
    Ic,
    Ec,
    rc,
    m: Ic - rc,
    h: Ec - rc,
    grubler: Ic - Ec,
    dofs: joints.map((j, i) => ({ id: j.id, dof: (freedoms[i] as Matrix).cols })),
    sigma: raw.map((s) => s / max),
  };
}
