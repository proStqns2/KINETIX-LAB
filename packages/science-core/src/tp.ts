import { analyseCircuit, CIRCUIT_PRESETS } from './circuits';
import { CONTROL_PRESETS, closedLoop } from './control';

export const TP_IDS = ['tp01', 'tp02', 'tp03', 'tp04'] as const;
export type TpId = (typeof TP_IDS)[number];

export interface TpQuiz {
  question: string;
  options: readonly string[];
  correctIndex: number;
  explanation: string;
}

export interface TpDefinition {
  id: TpId;
  title: string;
  discipline: string;
  level: 'Sup' | 'Spé' | 'Ingé';
  labPath: string;
  objective: string;
  protocol: readonly string[];
  quiz: TpQuiz;
}

export interface TpTheory {
  id: string;
  label: string;
  unit: string;
  value: number;
}

export const TP_DEFINITIONS: readonly TpDefinition[] = [
  {
    id: 'tp01',
    title: 'TP01 · Mobilité d’un mécanisme plan',
    discipline: 'Mécanique · cinématique',
    level: 'Sup',
    labPath: '/spark',
    objective: 'Vérifier la mobilité d’une chaîne cinématique avec la relation de Grübler.',
    protocol: [
      'Ouvrir SI-Spark et relever le nombre de solides et de liaisons.',
      'Appliquer m = 3(n − 1) − 2j₁ − j₂.',
      'Comparer la mobilité théorique à la mesure du modèle.',
    ],
    quiz: {
      question: 'Combien de degrés de liberté une liaison pivot complète retire-t-elle en plan ?',
      options: ['Un', 'Deux', 'Trois'],
      correctIndex: 1,
      explanation:
        'En plan, une liaison pivot complète retire deux degrés de liberté : translation et rotation ne sont plus libres autour de l’axe.',
    },
  },
  {
    id: 'tp02',
    title: 'TP02 · Correcteur PID en SLCI',
    discipline: 'Automatique · asservissement',
    level: 'Spé',
    labPath: '/simlab?vue=automatique',
    objective: 'Comparer le gain statique de la boucle fermée à la sortie mesurée.',
    protocol: [
      'Ouvrir SI-SimLab dans la vue Automatique / SLCI.',
      'Choisir le moteur à courant continu et son correcteur PID.',
      'Relever le gain statique de la boucle et la sortie à régime permanent.',
    ],
    quiz: {
      question: 'Quel correcteur ajoute une action proportionnelle à l’intégrale de l’erreur ?',
      options: ['P', 'PI', 'PD'],
      correctIndex: 1,
      explanation:
        'Le correcteur PI combine un terme proportionnel et un terme intégral ; PD ajoute une dérivée.',
    },
  },
  {
    id: 'tp03',
    title: 'TP03 · Résonance d’un filtre RLC',
    discipline: 'Électronique · filtres',
    level: 'Spé',
    labPath: '/elec-lab?circuit=rlc-band',
    objective: 'Calculer la fréquence de résonance d’un circuit RLC série.',
    protocol: [
      'Ouvrir Circuit Lab et charger le filtre RLC passe-bande.',
      'Relever L, C et calculer f₀ = 1 / (2π√(LC)).',
      'Mesurer la fréquence de résonance et comparer les deux valeurs.',
    ],
    quiz: {
      question: 'À la résonance d’un RLC série, quelle est l’impédance minimale ?',
      options: ['R', 'L', 'C'],
      correctIndex: 0,
      explanation: 'Les réactances inductive et capacitive se compensent ; il reste la résistance R.',
    },
  },
  {
    id: 'tp04',
    title: 'TP04 · Thévenin et Norton',
    discipline: 'Génie électrique · dipôles',
    level: 'Ingé',
    labPath: '/elec-lab?circuit=divider',
    objective: 'Vérifier les équivalents de Thévenin et Norton d’un diviseur de tension.',
    protocol: [
      'Ouvrir Circuit Lab et charger le pont diviseur.',
      'Calculer E_th = V·R2/(R1 + R2) et R_th = R1∥R2.',
      'En déduire I_N = E_th/R_th et comparer avec la mesure.',
    ],
    quiz: {
      question: 'Quelle expression donne la tension de Thévenin d’un diviseur ?',
      options: ['V·R1/(R1 + R2)', 'V·R2/(R1 + R2)', 'V·(R1 + R2)'],
      correctIndex: 1,
      explanation: 'La tension de sortie est aux bornes de R2 ; elle vaut donc V·R2/(R1 + R2).',
    },
  },
];

function preset(id: string) {
  const found = CIRCUIT_PRESETS.find((item) => item.id === id) ?? CIRCUIT_PRESETS[0];
  if (!found) throw new Error('Le catalogue de circuits est vide.');
  return found.spec;
}

/** Grandeurs théoriques calculées à partir des modèles, sans résultat prédéfini. */
export function theoryFor(id: TpId): TpTheory {
  switch (id) {
    case 'tp01': {
      const bodies = 5;
      const lowerPairs = 5;
      const higherPairs = 0;
      return {
        id: 'mobilite',
        label: 'Mobilité de Grübler',
        unit: '',
        value: 3 * (bodies - 1) - 2 * lowerPairs - higherPairs,
      };
    }
    case 'tp02': {
      const selected = CONTROL_PRESETS.find((item) => item.id === 'dc-motor') ?? CONTROL_PRESETS[0];
      if (!selected) throw new Error('Le catalogue SLCI est vide.');
      const transfer = closedLoop(selected.config).tracking;
      const numerator = transfer.numerator.at(-1);
      const denominator = transfer.denominator.at(-1);
      if (numerator === undefined || denominator === undefined || denominator === 0) {
        throw new Error('Le gain statique de cette boucle n’est pas défini.');
      }
      return {
        id: 'gain-statique',
        label: 'Gain statique de la boucle',
        unit: '',
        value: numerator / denominator,
      };
    }
    case 'tp03': {
      const analysis = analyseCircuit(preset('rlc-band'));
      if (analysis.resonanceOmega === null) throw new Error('La résonance RLC est indéfinie.');
      return {
        id: 'frequence-resonance',
        label: 'Fréquence de résonance',
        unit: 'Hz',
        value: analysis.resonanceOmega / (2 * Math.PI),
      };
    }
    case 'tp04': {
      const analysis = analyseCircuit(preset('divider'));
      return {
        id: 'tension-thevenin',
        label: 'Tension de Thévenin',
        unit: 'V',
        value: analysis.equivalent.voltage,
      };
    }
  }
}

export function tpDefinition(id: string): TpDefinition | null {
  return TP_DEFINITIONS.find((item) => item.id === id) ?? null;
}
