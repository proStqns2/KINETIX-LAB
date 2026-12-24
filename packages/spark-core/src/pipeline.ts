import {
  analyzeDefinition,
  equivalenceClasses,
  JOINTS,
  type MechanismDef,
  type Mobility,
  normalizeMechanism,
  type Params,
} from '@kinetix/domain-kinematics';
import { type CurrentModel, type Interpretation, interpret } from './interpret';

export const STAGES = ['Compréhension', 'Plan', 'Modèle', 'Validation', 'Rendu'] as const;
export type StageName = (typeof STAGES)[number];

export interface StageReport {
  name: StageName;
  status: 'done' | 'failed';
  /** Durée mesurée, en millisecondes. */
  ms: number;
  detail: string;
}

export interface LocalRun {
  interpretation: Interpretation;
  stages: StageReport[];
  model: { def: MechanismDef; params: Params; mobility: Mobility } | null;
}

export const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n > 1 ? many : one}`;

export function describeInterpretation(i: Interpretation): string {
  if (i.kind === 'unknown') return i.reason;
  const values = i.readings.map((r) => {
    const unit = r.param.unit ? ` ${r.param.unit}` : '';
    const clamped = r.value !== r.requested ? ` (demandé : ${r.requested}${unit}, borné)` : '';
    return `${r.param.symbol} = ${r.value}${unit}${clamped}`;
  });
  const head = i.kind === 'patch' ? `Modification de « ${i.def.name} »` : `« ${i.def.name} » reconnu`;
  const dims =
    values.length > 0 ? ` ; ${values.join(', ')}` : i.kind === 'match' ? ' ; dimensions par défaut' : '';
  const lost = i.unassigned.length > 0 ? `. Non attribué : ${i.unassigned.join(', ')}` : '';
  return `${head}${dims}${lost}.`;
}

/** Exécute les cinq étapes en local et chronomètre chacune d'elles. */
export function runLocal(input: string, current?: CurrentModel): LocalRun {
  const stages: StageReport[] = [];
  const stage = <T>(name: StageName, work: () => { value: T; detail: string; failed?: boolean }): T => {
    const start = performance.now();
    const { value, detail, failed } = work();
    stages.push({ name, status: failed ? 'failed' : 'done', ms: performance.now() - start, detail });
    return value;
  };

  const interpretation = stage('Compréhension', () => {
    const value = interpret(input, current);
    return { value, detail: describeInterpretation(value), failed: value.kind === 'unknown' };
  });
  if (interpretation.kind === 'unknown') return { interpretation, stages, model: null };

  const { def, params } = interpretation;
  const state = stage('Plan', () => {
    const value = def.at(params, def.driver(params).min);
    const classes = equivalenceClasses(value);
    const contacts = normalizeMechanism(value).joints;
    const types = [...new Set(contacts.map((j) => (j.name ?? JOINTS[j.type].label).toLowerCase()))];
    return {
      value,
      detail: `${plural(classes.length, 'classe')} d'équivalence, ${plural(contacts.length, 'contact cinématique')} (${types.join(', ')}).`,
    };
  });
  const problem = stage('Modèle', () => {
    const value = def.check(params);
    return { value, detail: value ?? 'Dimensions compatibles : la chaîne se ferme.', failed: value !== null };
  });
  if (problem) return { interpretation, stages, model: null };

  const mobility = stage('Validation', () => {
    const { generic: g } = analyzeDefinition(def, params, def.space);
    return {
      value: g,
      detail: `γ = ${g.gamma}, Ic = ${g.Ic}, Ec = ${g.Ec}, rang ${g.rc} ⇒ m = ${g.m}, h = ${g.h}.`,
    };
  });
  stage('Rendu', () => ({
    value: null,
    detail: `${plural(state.scene.length, 'élément')} de schéma générés.`,
  }));
  return { interpretation, stages, model: { def, params, mobility } };
}
