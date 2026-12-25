import {
  analyzeDefinition,
  equivalenceClasses,
  JOINTS,
  type MechanismDef,
  normalizeMechanism,
  type Params,
} from '@kinetix/domain-kinematics';
import { formatValue } from '../../lib/format';

export interface StudyFact {
  label: string;
  value: string;
}

export interface StudyStep {
  id: string;
  title: string;
  description: string;
  facts: StudyFact[];
  note?: string;
}

const fact = (label: string, value: string | number): StudyFact => ({ label, value: String(value) });

/** sept étapes relues à partir du même modèle et de la même pose. */
export function buildStudy(def: MechanismDef, params: Params, q: number): StudyStep[] {
  const driver = def.driver(params);
  const state = def.at(params, q);
  const classes = equivalenceClasses(state);
  const normalized = normalizeMechanism(state);
  const mobility = analyzeDefinition(def, params, def.space).generic;
  const internal = state.joints.length - normalized.joints.length;
  const dimensions: StudyFact[] = def.params.length
    ? def.params.map((param) => fact(param.label, formatValue(params[param.id] ?? param.default, param.unit)))
    : [fact('Dimensions', 'Aucune dimension à régler')];

  return [
    {
      id: 'modele',
      title: 'Choisir le modèle',
      description: 'Fixer le mécanisme et l’hypothèse de calcul avant de lire les résultats.',
      facts: [
        fact('Mécanisme', def.name),
        fact('Espace', def.space === 'plan' ? 'plan (x, y)' : 'espace (x, y, z)'),
        fact('Entrée', `${driver.label} · ${formatValue(q, driver.unit)}`),
      ],
      note: def.summary,
    },
    {
      id: 'dimensions',
      title: 'Définir les dimensions',
      description: 'Les paramètres bornés du modèle sont les seules grandeurs à modifier manuellement.',
      facts: dimensions,
    },
    {
      id: 'pose',
      title: 'Construire la pose',
      description: 'La position d’entrée produit les solides, les contacts et les grandeurs de sortie.',
      facts: [
        fact('Solides', state.bodies.length),
        fact('Contacts', state.joints.length),
        ...state.outputs.map((output) => fact(output.label, formatValue(output.value, output.unit))),
      ],
    },
    {
      id: 'classes',
      title: 'Regrouper les solides',
      description:
        'Une classe d’équivalence rassemble les pièces sans mouvement relatif ; le bâti forme une classe.',
      facts: classes.map((group) => fact(group.ground ? 'Bâti' : 'Classe', group.name)),
    },
    {
      id: 'liaisons',
      title: 'Normaliser les contacts',
      description: 'Les contacts internes à une classe sont écartés du graphe et du solveur.',
      facts: [
        fact('Contacts conservés', normalized.joints.length),
        fact('Assemblages internes', internal),
        ...normalized.joints.map((joint) => fact(joint.id, joint.name ?? JOINTS[joint.type].label)),
      ],
    },
    {
      id: 'mobilite',
      title: 'Calculer la mobilité',
      description: 'Le rang du système de fermeture distingue la mobilité utile de l’hyperstatisme.',
      facts: [
        fact('Solides S', mobility.S),
        fact('Liaisons L', mobility.L),
        fact('Cycles γ', mobility.gamma),
        fact('Inconnues Ic', mobility.Ic),
        fact('Équations Ec', mobility.Ec),
        fact('Rang rc', mobility.rc),
        fact('Mobilité m', mobility.m),
        fact('Hyperstatisme h', mobility.h),
      ],
      note:
        mobility.h === 0
          ? 'Le montage est isostatique dans l’hypothèse choisie.'
          : 'Des redondances cinématiques sont possibles : h est non nul.',
    },
    {
      id: 'bilan',
      title: 'Vérifier et partager',
      description: 'Relire les grandeurs et les hypothèses avant d’exporter le schéma ou la course.',
      facts: [
        fact('Position relue', formatValue(q, driver.unit)),
        ...state.outputs.map((output) => fact(output.label, formatValue(output.value, output.unit))),
      ],
      note: def.note ?? 'Les exports conservent le modèle, ses paramètres et la pose affichée.',
    },
  ];
}
