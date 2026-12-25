import type { JointType } from '@kinetix/domain-kinematics';

export type IsoCategory = 'iso' | 'transmission' | 'action';
export interface IsoCatalogEntry {
  id: string;
  label: string;
  code: string;
  category: IsoCategory;
  jointType?: JointType;
  mechanismId?: string;
  available: 'editor' | 'library' | 'soon';
  note: string;
}

const normalized: Array<[JointType, string, string]> = [
  ['encastrement', 'Encastrement', 'ISO-ENC'],
  ['pivot', 'Pivot', 'ISO-R'],
  ['glissiere', 'Glissière', 'ISO-P'],
  ['helicoidale', 'Hélicoïdale', 'ISO-H'],
  ['pivot-glissant', 'Pivot glissant', 'ISO-C'],
  ['spherique-doigt', 'Rotule à doigt', 'ISO-Sd'],
  ['rotule', 'Rotule sphérique', 'ISO-S'],
  ['appui-plan', 'Appui plan', 'ISO-E'],
  ['lineaire-annulaire', 'Linéaire annulaire', 'ISO-Sc'],
  ['lineaire-rectiligne', 'Linéaire rectiligne', 'ISO-Cp'],
  ['ponctuelle', 'Contact ponctuel', 'ISO-Sp'],
];

export const ISO_CATALOG: readonly IsoCatalogEntry[] = [
  ...normalized.map(([jointType, label, code]) => ({
    id: jointType,
    label,
    code,
    category: 'iso' as const,
    jointType,
    available: 'editor' as const,
    note: `${jointType} · liaison normalisée éditable dans le solveur local.`,
  })),
  {
    id: 'cardan',
    label: 'Joint de Cardan',
    code: 'ISO-UJ',
    category: 'iso',
    mechanismId: 'cardan',
    available: 'library',
    note: 'Ouvre le modèle Cardan complet de la bibliothèque.',
  },
  ...(
    [
      ['engrenage', 'Engrenage', 'ISO-G'],
      ['courroie-poulie', 'Poulie-courroie', 'ISO-BP'],
      ['chaine-pignon', 'Pignons et chaîne', 'ISO-CH'],
      ['came-galet', 'Came et galet', 'ISO-CM'],
      ['cremaillere', 'Pignon-crémaillère', 'ISO-RP'],
    ] as Array<[string, string, string]>
  ).map(([id, label, code]) => ({
    id,
    label,
    code,
    category: 'transmission' as const,
    available: 'soon' as const,
    note: 'Correspondance fonctionnelle prévue ; pas de faux solveur de transmission.',
  })),
  ...(
    [
      ['ressort', 'Ressort hélicoïdal', 'ISO-SPR'],
      ['amortisseur', 'Amortisseur visqueux', 'ISO-DMP'],
      ['verin', 'Vérin linéaire', 'ISO-ACT'],
    ] as Array<[string, string, string]>
  ).map(([id, label, code]) => ({
    id,
    label,
    code,
    category: 'action' as const,
    available: 'soon' as const,
    note: 'Actionneur à modéliser ; bientôt, sans résultat fictif.',
  })),
] as const;

export const ISO_FILTERS = [
  { id: 'all', label: 'Tous 20', count: 20 },
  { id: 'iso', label: 'ISO 12', count: 12 },
  { id: 'transmission', label: 'Trans. 5', count: 5 },
  { id: 'action', label: 'Act. 3', count: 3 },
] as const;

export function filterIsoCatalog(query: string, category: string): readonly IsoCatalogEntry[] {
  const normalize = (value: string) =>
    value
      .trim()
      .toLocaleLowerCase('fr')
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '');
  const normalizedQuery = normalize(query);
  return ISO_CATALOG.filter(
    (entry) =>
      (category === 'all' || entry.category === category) &&
      (!normalizedQuery || normalize(`${entry.label} ${entry.code} ${entry.id}`).includes(normalizedQuery)),
  );
}
