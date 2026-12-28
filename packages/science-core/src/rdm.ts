import { type BeamSpec, BeamSpecSchema } from './schemas';

export interface BeamMaterial {
  id: string;
  name: string;
  young: number;
  elasticLimit: number;
}

/** Matériaux usuels : module d'Young et limite élastique conventionnelle, en pascals. */
export const BEAM_MATERIALS: readonly BeamMaterial[] = [
  { id: 'steel-s235', name: 'Acier S235', young: 200e9, elasticLimit: 235e6 },
  { id: 'steel-s355', name: 'Acier S355', young: 210e9, elasticLimit: 355e6 },
  { id: 'aluminium', name: 'Aluminium 6061', young: 70e9, elasticLimit: 275e6 },
  { id: 'oak', name: 'Bois de chêne', young: 10e9, elasticLimit: 40e6 },
  { id: 'concrete', name: 'Béton C30', young: 32e9, elasticLimit: 30e6 },
];

export interface BeamPreset {
  id: string;
  name: string;
  description: string;
  spec: BeamSpec;
}

export const BEAM_PRESETS: readonly BeamPreset[] = [
  {
    id: 'console-acier',
    name: 'Console acier · charge en bout',
    description: 'Poutre rectangulaire encastrée, charge concentrée à l’extrémité libre.',
    spec: {
      section: 'rect',
      support: 'console',
      load: 'point',
      length: 1,
      young: 200e9,
      elasticLimit: 235e6,
      loadValue: 1000,
      width: 0.05,
      height: 0.1,
    },
  },
  {
    id: 'appuyee-alu',
    name: 'Poutre appuyée aluminium · charge répartie',
    description: 'Poutre rectangulaire simplement appuyée, charge répartie sur toute la travée.',
    spec: {
      section: 'rect',
      support: 'appuyee',
      load: 'uniform',
      length: 2,
      young: 70e9,
      elasticLimit: 275e6,
      loadValue: 2000,
      width: 0.06,
      height: 0.12,
    },
  },
  {
    id: 'tube-acier',
    name: 'Tube acier · charge au centre',
    description: 'Tube circulaire simplement appuyé, charge concentrée à mi-travée.',
    spec: {
      section: 'tube',
      support: 'appuyee',
      load: 'point',
      length: 1.5,
      young: 210e9,
      elasticLimit: 355e6,
      loadValue: 5000,
      outerDiameter: 0.08,
      innerDiameter: 0.06,
    },
  },
  {
    id: 'console-bois',
    name: 'Console bois · charge répartie',
    description: 'Poutre bois encastrée, charge répartie : la flèche devient vite visible.',
    spec: {
      section: 'rect',
      support: 'console',
      load: 'uniform',
      length: 1.2,
      young: 10e9,
      elasticLimit: 40e6,
      loadValue: 800,
      width: 0.08,
      height: 0.16,
    },
  },
];

const FIRST_PRESET = BEAM_PRESETS[0];
if (!FIRST_PRESET) throw new Error('Le catalogue de poutres est vide.');
export const DEFAULT_BEAM: BeamSpec = FIRST_PRESET.spec;

export interface SectionProperties {
  /** Moment quadratique I, en m⁴. */
  inertia: number;
  /** Aire de la section, en m². */
  area: number;
  /** Distance de la fibre extrême à l’axe neutre, en m. */
  extremeFiber: number;
}

export interface BeamSample {
  /** Abscisse x depuis l’appui de gauche (console : l’encastrement), en m. */
  x: number;
  /** Flèche v(x), positive vers le bas, en m. */
  deflection: number;
  /** Moment fléchissant M(x), en N·m. */
  moment: number;
}

export interface BeamAnalysis {
  spec: BeamSpec;
  section: SectionProperties;
  /** Moment maximal, en N·m. */
  maxMoment: number;
  /** Contrainte maximale de flexion σ = M·c/I, en pascals. */
  maxStress: number;
  /** Flèche maximale, positive vers le bas, en m. */
  maxDeflection: number;
  /** Position de la flèche maximale, en m. */
  deflectionPosition: number;
  /** Coefficient de sécurité élastique Re / σmax. */
  safetyFactor: number | null;
  /** Flèche rapportée au repère usuel L/200 (sans valeur normative). */
  deflectionRatio: number;
  /** Courbe échantillonnée : flèche et moment le long de la poutre. */
  samples: BeamSample[];
  /** Étapes de calcul lisibles, sans résultat deviné. */
  steps: string[];
}

function positive(value: number | undefined, label: string): number {
  if (value === undefined || !(value > 0)) throw new Error(`${label} doit être strictement positif.`);
  return value;
}

export function sectionProperties(spec: BeamSpec): SectionProperties {
  switch (spec.section) {
    case 'rect': {
      const b = positive(spec.width, 'La largeur b');
      const h = positive(spec.height, 'La hauteur h');
      return { inertia: (b * h ** 3) / 12, area: b * h, extremeFiber: h / 2 };
    }
    case 'circle': {
      const d = positive(spec.diameter, 'Le diamètre d');
      return { inertia: (Math.PI * d ** 4) / 64, area: (Math.PI * d ** 2) / 4, extremeFiber: d / 2 };
    }
    case 'tube': {
      const outer = positive(spec.outerDiameter, 'Le diamètre extérieur D');
      const inner = spec.innerDiameter ?? 0;
      if (!(inner >= 0 && inner < outer)) {
        throw new Error('Le diamètre intérieur doit être inférieur au diamètre extérieur.');
      }
      return {
        inertia: (Math.PI * (outer ** 4 - inner ** 4)) / 64,
        area: (Math.PI * (outer ** 2 - inner ** 2)) / 4,
        extremeFiber: outer / 2,
      };
    }
    case 'i-beam': {
      const flangeWidth = positive(spec.flangeWidth, 'La largeur de semelle B');
      const flangeThickness = positive(spec.flangeThickness, 'L’épaisseur de semelle tf');
      const webThickness = positive(spec.webThickness, 'L’épaisseur d’âme tw');
      const height = positive(spec.height, 'La hauteur totale h');
      const webHeight = height - 2 * flangeThickness;
      if (!(webHeight > 0)) throw new Error('La hauteur d’âme doit être positive : h > 2·tf.');
      if (!(webThickness < flangeWidth)) {
        throw new Error('L’épaisseur d’âme doit être inférieure à la largeur de semelle.');
      }
      return {
        inertia: (flangeWidth * height ** 3 - (flangeWidth - webThickness) * webHeight ** 3) / 12,
        area: 2 * flangeWidth * flangeThickness + webHeight * webThickness,
        extremeFiber: height / 2,
      };
    }
  }
}

function deflectionAt(spec: BeamSpec, inertia: number, x: number): number {
  const { length, loadValue: load } = spec;
  const ei = spec.young * inertia;
  if (spec.support === 'console') {
    if (spec.load === 'point') return (load * x ** 2 * (3 * length - x)) / (6 * ei);
    return (load * x ** 2 * (6 * length ** 2 - 4 * length * x + x ** 2)) / (24 * ei);
  }
  if (spec.load === 'point') {
    const distance = Math.min(x, length - x);
    return (load * distance * (3 * length ** 2 - 4 * distance ** 2)) / (48 * ei);
  }
  return (load * x * (length ** 3 - 2 * length * x ** 2 + x ** 3)) / (24 * ei);
}

function momentAt(spec: BeamSpec, x: number): number {
  const { length, loadValue: load } = spec;
  if (spec.support === 'console') {
    if (spec.load === 'point') return load * (length - x);
    return (load * (length - x) ** 2) / 2;
  }
  if (spec.load === 'point') return (load / 2) * Math.min(x, length - x);
  return (load * x * (length - x)) / 2;
}

function maxMomentFor(spec: BeamSpec): number {
  const { length, loadValue: load } = spec;
  if (spec.support === 'console') {
    return spec.load === 'point' ? load * length : (load * length ** 2) / 2;
  }
  return spec.load === 'point' ? (load * length) / 4 : (load * length ** 2) / 8;
}

function maxDeflectionFor(spec: BeamSpec, inertia: number): { value: number; position: number } {
  const { length, loadValue: load } = spec;
  const ei = spec.young * inertia;
  if (spec.support === 'console') {
    return spec.load === 'point'
      ? { value: (load * length ** 3) / (3 * ei), position: length }
      : { value: (load * length ** 4) / (8 * ei), position: length };
  }
  return spec.load === 'point'
    ? { value: (load * length ** 3) / (48 * ei), position: length / 2 }
    : { value: (5 * load * length ** 4) / (384 * ei), position: length / 2 };
}

/** Poutre d’Euler-Bernoulli, section constante, petites déformations : tout est recalculé. */
export function analyseBeam(input: BeamSpec): BeamAnalysis {
  const spec = BeamSpecSchema.parse(input);
  const section = sectionProperties(spec);
  const maxMoment = maxMomentFor(spec);
  const maxStress = (maxMoment * section.extremeFiber) / section.inertia;
  const { value: maxDeflection, position: deflectionPosition } = maxDeflectionFor(spec, section.inertia);
  const safetyFactor = maxStress > 0 ? spec.elasticLimit / maxStress : null;
  const samples: BeamSample[] = Array.from({ length: 41 }, (_, index) => {
    const x = (spec.length * index) / 40;
    return { x, deflection: deflectionAt(spec, section.inertia, x), moment: momentAt(spec, x) };
  });
  const loadLabel = spec.load === 'point' ? `F = ${spec.loadValue} N` : `q = ${spec.loadValue} N/m`;
  const supportLabel = spec.support === 'console' ? 'encastrée-libre' : 'simplement appuyée';
  return {
    spec,
    section,
    maxMoment,
    maxStress,
    maxDeflection,
    deflectionPosition,
    safetyFactor,
    deflectionRatio: maxDeflection / (spec.length / 200),
    samples,
    steps: [
      `Section : I = ${section.inertia.toExponential(6)} m⁴, c = ${section.extremeFiber.toExponential(6)} m, A = ${section.area.toExponential(6)} m².`,
      `Poutre ${supportLabel}, ${loadLabel}, L = ${spec.length} m, E = ${spec.young.toExponential(6)} Pa.`,
      `Moment maximal : Mmax = ${maxMoment.toExponential(6)} N·m.`,
      `Contrainte maximale : σmax = Mmax·c/I = ${maxStress.toExponential(6)} Pa (${(maxStress / 1e6).toFixed(3)} MPa).`,
      `Flèche maximale : vmax = ${maxDeflection.toExponential(6)} m à x = ${deflectionPosition.toFixed(3)} m.`,
      `Sécurité élastique : Re/σmax = ${safetyFactor === null ? '∞ (charge nulle)' : safetyFactor.toFixed(3)}.`,
    ],
  };
}
