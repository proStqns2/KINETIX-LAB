import { analyseCircuit, CIRCUIT_PRESETS } from './circuits';
import { CONTROL_PRESETS, closedLoop } from './control';
import { analyseBeam, BEAM_PRESETS } from './rdm';
import { analyseThermique } from './thermal';

export const TP_IDS = ['tp01', 'tp02', 'tp03', 'tp04', 'tp05', 'tp06'] as const;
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
  {
    id: 'tp05',
    title: 'TP05 · Flèche et contrainte d’une poutre',
    discipline: 'Résistance des matériaux',
    level: 'Spé',
    labPath: '/rdm-lab',
    objective:
      'Calculer le moment fléchissant, la flèche et la contrainte maximale d’une poutre Euler-Bernoulli.',
    protocol: [
      'Ouvrir RDM Lab et charger la console en acier.',
      'Relever L, E, la section et la charge appliquée.',
      'Comparer la flèche et la contrainte théoriques à la mesure.',
    ],
    quiz: {
      question: 'La flèche maximale d’une console soumise à une charge en bout est proportionnelle à…',
      options: ['F·L²', 'F·L³', 'F·L⁴'],
      correctIndex: 1,
      explanation:
        'Pour une console avec charge concentrée en bout, vmax = F·L³/(3EI) : la flèche croît comme L³.',
    },
  },
  {
    id: 'tp06',
    title: 'TP06 · Conduction à travers une paroi',
    discipline: 'Thermique du bâtiment',
    level: 'Spé',
    labPath: '/thermal-lab',
    objective: 'Calculer la résistance thermique, le flux et la conductance d’une paroi multicouche.',
    protocol: [
      'Ouvrir Thermal Lab et composez la paroi de l’intérieur vers l’extérieur.',
      'Relever les épaisseurs et conductivités des couches.',
      'Calculer Rt = Σ eᵢ/λᵢ + 1/hᵢ + 1/hₑ puis le flux Φ = S·ΔT/Rt.',
    ],
    quiz: {
      question: 'Que vaut la conductance U d’une paroi pour une résistance totale Rt = 2,5 (m²·K)/W ?',
      options: ['0,25 W/(m²·K)', '0,4 W/(m²·K)', '2,5 W/(m²·K)'],
      correctIndex: 1,
      explanation: 'La conductance est l’inverse de la résistance totale : U = 1/Rt = 1/2,5 = 0,4 W/(m²·K).',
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
    case 'tp05': {
      const presetBeam = BEAM_PRESETS.find((item) => item.id === 'console-acier') ?? BEAM_PRESETS[0];
      if (!presetBeam) throw new Error('Le catalogue de poutres est vide.');
      const analysis = analyseBeam(presetBeam.spec);
      return {
        id: 'contrainte-max',
        label: 'Contrainte maximale de flexion',
        unit: 'MPa',
        value: analysis.maxStress / 1e6,
      };
    }
    case 'tp06': {
      const analysis = analyseThermique({
        surface: 10,
        insideTemp: 20,
        outsideTemp: -5,
        insideExchange: 8,
        outsideExchange: 25,
        layers: [{ material: 'concrete', conductivity: 1.7, thickness: 0.2, label: 'Béton' }],
      });
      return {
        id: 'conductance-u',
        label: 'Conductance de la paroi',
        unit: 'W/(m²·K)',
        value: analysis.uValue,
      };
    }
  }
}

export function tpDefinition(id: string): TpDefinition | null {
  return TP_DEFINITIONS.find((item) => item.id === id) ?? null;
}
