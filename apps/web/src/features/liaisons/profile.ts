import { freedom, JOINTS, type Joint, type JointInfo, type JointType } from '@kinetix/domain-kinematics';

export const TORSION_COMPONENTS = ['ωx', 'ωy', 'ωz', 'vx', 'vy', 'vz'] as const;
export const JOINT_CATALOG = Object.entries(JOINTS) as [JointType, JointInfo][];

export interface TorsorRow {
  label: string;
  values: number[];
}

/** Base des mouvements relatifs, normalisée avec une longueur de référence de 1 000 mm. */
export function torsorRows(joint: Joint, length = 1000): TorsorRow[] {
  const basis = freedom(joint, length);
  return Array.from({ length: basis.cols }, (_, index) => ({
    label: `Mouvement ${index + 1}`,
    values: Array.from(basis.column(index)),
  }));
}

const plain = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr');

/** Recherche insensible aux accents dans le lexique et les identifiants du modèle. */
export function jointMatches(joint: Joint, query: string): boolean {
  const needle = plain(query.trim());
  if (!needle) return true;
  const haystack = plain(
    [joint.id, joint.name ?? '', JOINTS[joint.type].label, JOINTS[joint.type].axisRole, ...joint.bodies].join(
      ' ',
    ),
  );
  return haystack.includes(needle);
}
