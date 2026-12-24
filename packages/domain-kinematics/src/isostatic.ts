import { normalizeMechanism } from './classes';
import { JOINTS, type Joint, type JointType } from './joints';
import { analyzeMobility, type Mechanism, type Mobility } from './mobility';

/**
 * Remplacements autorisés. Chaque liaison ne peut être remplacée que par une liaison qui CONTIENT
 * ses mouvements : le mouvement d'origine est donc conservé, et si m ne change pas, c'est
 * exactement le même mouvement.
 */
const RELEASES: Partial<Record<JointType, JointType[]>> = {
  pivot: ['pivot-glissant', 'rotule', 'lineaire-annulaire'],
  glissiere: ['pivot-glissant', 'lineaire-annulaire'],
  helicoidale: [],
  'pivot-glissant': ['lineaire-annulaire'],
  rotule: ['lineaire-annulaire'],
  'lineaire-rectiligne': ['ponctuelle'],
};

const MAX_COMBINATIONS = 6000;

export interface IsostaticProposal {
  changes: { id: string; from: JointType; to: JointType }[];
  joints: Joint[];
  mobility: Mobility;
}

export interface IsostaticResult {
  initial: Mobility;
  /** Triées : le moins de liaisons modifiées d'abord. */
  proposals: IsostaticProposal[];
  tested: number;
  /** Vrai si la recherche a été bornée avant d'épuiser les combinaisons. */
  truncated: boolean;
}

/** Cherche les montages isostatiques (h = 0) de même mobilité, chacun recalculé par le solveur. */
export function findIsostatic(mechanism: Mechanism, limit = 3): IsostaticResult {
  const normalized = normalizeMechanism(mechanism);
  const initial = analyzeMobility(normalized, 'spatial');
  if (initial.h === 0) return { initial, proposals: [], tested: 0, truncated: false };

  const options = normalized.joints.map((j) => [j.type, ...(RELEASES[j.type] ?? [])]);
  const found: IsostaticProposal[] = [];
  let tested = 0;
  let truncated = false;

  const visit = (index: number, types: JointType[], addedDof: number): void => {
    // Même mobilité et h = 0 imposent exactement `initial.h` degrés de liberté ajoutés.
    if (addedDof > initial.h || truncated) return;
    if (index === options.length) {
      if (addedDof !== initial.h) return;
      if (tested >= MAX_COMBINATIONS) {
        truncated = true;
        return;
      }
      tested++;
      const joints = normalized.joints.map((j, i) => ({ ...j, type: types[i] as JointType }));
      const mobility = analyzeMobility({ bodies: normalized.bodies, joints }, 'spatial');
      if (mobility.h !== 0 || mobility.m !== initial.m) return;
      const changes = normalized.joints.flatMap((j, i) =>
        j.type === types[i] ? [] : [{ id: j.id, from: j.type, to: types[i] as JointType }],
      );
      found.push({ changes, joints, mobility });
      return;
    }
    const joint = normalized.joints[index] as Joint;
    for (const type of options[index] as JointType[]) {
      visit(index + 1, [...types, type], addedDof + JOINTS[type].dof - JOINTS[joint.type].dof);
    }
  };
  visit(0, [], 0);

  found.sort((a, b) => a.changes.length - b.changes.length);
  return { initial, proposals: found.slice(0, limit), tested, truncated };
}
