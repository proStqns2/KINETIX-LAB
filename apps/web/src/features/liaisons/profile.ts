import { freedom, JOINTS, type Joint } from '@kinetix/domain-kinematics';

export const TORSION_COMPONENTS = ['ωx', 'ωy', 'ωz', 'vx', 'vy', 'vz'] as const;

export interface JointCatalogEntry {
  id: string;
  label: string;
  axisRole: string;
  /** Null pour un usage de transmission, qui n’est pas un contact élémentaire du solveur. */
  dof: number | null;
  category: 'elementaire' | 'transmission';
  note: string;
}

const ELEMENTARY: readonly JointCatalogEntry[] = Object.entries(JOINTS).map(([type, info]) => ({
  id: type,
  label: info.label,
  axisRole: info.axisRole,
  dof: info.dof,
  category: 'elementaire',
  note: 'Contact élémentaire normalisé ISO 3952.',
}));

/** Usages courants de transmission : ils ne sont pas présentés comme des contacts du solveur. */
const TRANSMISSIONS: readonly JointCatalogEntry[] = [
  {
    id: 'engrenage',
    label: 'Engrenage à dents',
    axisRole: 'axes des roues',
    dof: null,
    category: 'transmission',
    note: 'Transmission par denture ; le rapport de transmission doit être défini séparément.',
  },
  {
    id: 'engrenage-conique',
    label: 'Engrenage conique',
    axisRole: 'axes concourants',
    dof: null,
    category: 'transmission',
    note: 'Transmission entre axes concourants, sans torseur élémentaire implicite.',
  },
  {
    id: 'cremaillere',
    label: 'Crémaillère',
    axisRole: 'rotation ↔ translation',
    dof: null,
    category: 'transmission',
    note: 'Transforme une rotation en translation ; le pas de la denture est une donnée du modèle.',
  },
  {
    id: 'courroie',
    label: 'Courroie',
    axisRole: 'lien souple',
    dof: null,
    category: 'transmission',
    note: 'Transmission par lien souple ; ne pas la confondre avec un contact parfait.',
  },
  {
    id: 'chaine',
    label: 'Chaîne',
    axisRole: 'lien discret',
    dof: null,
    category: 'transmission',
    note: 'Transmission discrète entre pignons ; les maillons ne sont pas simulés ici.',
  },
  {
    id: 'poulie',
    label: 'Poulie',
    axisRole: 'axe de la poulie',
    dof: null,
    category: 'transmission',
    note: 'Organe de transmission associé à une courroie ou une chaîne.',
  },
  {
    id: 'roue-friction',
    label: 'Roue de friction',
    axisRole: 'contact de roulement',
    dof: null,
    category: 'transmission',
    note: 'Transmission par friction ; le glissement et l’usure ne sont pas calculés.',
  },
  {
    id: 'came',
    label: 'Came et poussoir',
    axisRole: 'profil de contact',
    dof: null,
    category: 'transmission',
    note: 'Conversion d’un mouvement selon le profil ; la géométrie du profil reste à définir.',
  },
  {
    id: 'cable',
    label: 'Câble',
    axisRole: 'tension',
    dof: null,
    category: 'transmission',
    note: 'Transmission par tension ; ne fonctionne que si le câble est tendu.',
  },
] as const;

/** 11 contacts élémentaires + 9 usages : 20 entrées, sans mélanger leur sémantique. */
export const JOINT_CATALOG: readonly JointCatalogEntry[] = [...ELEMENTARY, ...TRANSMISSIONS];
export const ELEMENTARY_JOINT_CATALOG = ELEMENTARY;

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
