import { analyzeDefinition, type MechanismDef, type Params } from '@kinetix/domain-kinematics';

export interface MechanicalSnapshot {
  mechanismId: string;
  params: Params;
  verified: boolean;
  message: string | null;
  /** λ = r/l, calculé uniquement lorsque les deux grandeurs sont disponibles. */
  lambda: number | null;
  /** C = 2r : course théorique de la manivelle, pas une mesure IA. */
  c: number | null;
  /** Course géométrique du moteur à la position générique. */
  stroke: number | null;
  fullRotation: boolean | null;
  mobility: number | null;
  hyperstatic: number | null;
  /** Grübler plan et Kutzbach spatial, avec leurs hypothèses propres. */
  grubler: number | null;
  kutzbach: number | null;
  planMobility: number | null;
  planHyperstatic: number | null;
  spatialMobility: number | null;
  spatialHyperstatic: number | null;
}

const numberParam = (params: Params, key: string): number | null => {
  const value = params[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
};

const emptySnapshot = (def: MechanismDef, params: Params): MechanicalSnapshot => ({
  mechanismId: def.id,
  params,
  verified: false,
  message: null,
  lambda: null,
  c: null,
  stroke: null,
  fullRotation: null,
  mobility: null,
  hyperstatic: null,
  grubler: null,
  kutzbach: null,
  planMobility: null,
  planHyperstatic: null,
  spatialMobility: null,
  spatialHyperstatic: null,
});

/** Grandeurs dérivées du mécanisme de bibliothèque, jamais copiées depuis une réponse IA. */
export function mechanicalSnapshot(def: MechanismDef, params: Params): MechanicalSnapshot {
  const base = emptySnapshot(def, params);
  const r = numberParam(params, 'r');
  const l = numberParam(params, 'l');
  const e = numberParam(params, 'e');
  if (r !== null && l !== null && l !== 0) base.lambda = r / l;
  if (r !== null) base.c = 2 * r;
  if (r !== null && l !== null && e !== null) base.fullRotation = Math.abs(e) + r < l;

  const problem = def.check(params);
  if (problem) return { ...base, message: problem };
  try {
    const primary = analyzeDefinition(def, params, def.space).generic;
    const plan = def.space === 'plan' ? primary : analyzeDefinition(def, params, 'plan').generic;
    const spatial = def.space === 'spatial' ? primary : analyzeDefinition(def, params, 'spatial').generic;
    const driver = def.driver(params);
    const state = def.at(params, driver.min + (driver.max - driver.min) * 0.391);
    base.stroke = state.outputs.find((output) => output.label === 'Course')?.value ?? null;
    base.mobility = primary.m;
    base.hyperstatic = primary.h;
    base.grubler = plan.grubler;
    base.kutzbach = spatial.grubler;
    base.planMobility = plan.m;
    base.planHyperstatic = plan.h;
    base.spatialMobility = spatial.m;
    base.spatialHyperstatic = spatial.h;
    base.verified = primary.m === def.expected.m && primary.h === def.expected.h;
    base.message = base.verified
      ? null
      : `Grandeurs recalculées : m = ${primary.m}, h = ${primary.h}; attendu m = ${def.expected.m}, h = ${def.expected.h}.`;
    return base;
  } catch (error) {
    console.error('Analyse cinématique du laboratoire impossible.', error);
    return {
      ...base,
      message: `Analyse cinématique indisponible : ${error instanceof Error ? error.message : 'erreur inconnue'}.`,
    };
  }
}
