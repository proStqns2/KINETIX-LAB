import { analyzeMobility, type Mechanism, type Mobility, type Space } from './mobility';
import type { MechanismDef, Params } from './scene';

export interface LibraryAnalysis {
  space: Space;
  /** Rang maximal sur le parcours : la mobilité du mécanisme en position générale. */
  generic: Mobility;
}

/** Positions irrégulières, pour ne pas tomber deux fois sur une symétrie du mécanisme. */
const SAMPLES = [0.137, 0.391, 0.618, 0.853];

/**
 * Le rang peut chuter dans une position singulière (point mort). On retient donc le rang maximal
 * sur plusieurs positions du parcours.
 */
export function analyzeDefinition(def: MechanismDef, params: Params, space: Space): LibraryAnalysis {
  const { min, max } = def.driver(params);
  const results = SAMPLES.map((t) => analyzeMobility(def.at(params, min + (max - min) * t), space));
  const generic = results.reduce((best, r) => (r.rc > best.rc ? r : best));
  return { space, generic };
}

export function genericState(def: MechanismDef, params: Params): Mechanism {
  const { min, max } = def.driver(params);
  return def.at(params, min + (max - min) * (SAMPLES[1] as number));
}
