import { defaultParams, findMechanism, type Params } from '@kinetix/domain-kinematics';
import * as z from 'zod/mini';
import { isLabExerciseId } from './exercise-ids';
import type { LabProject } from './schema';

const numericParam = z.pipe(
  z.pipe(
    z.unknown(),
    z.transform((value) => {
      if (typeof value === 'string') return value.trim() === '' ? Number.NaN : Number(value);
      return value;
    }),
  ),
  z.number(),
);

const textParam = (maxLength: number) => z.string().check(z.trim(), z.minLength(1), z.maxLength(maxLength));

/** Base Zod des clés communes ; les paramètres propres au mécanisme sont ajoutés ci-dessous. */
export const labSearchSchema = z.looseObject({
  m: z.optional(textParam(80)),
  r: z.optional(z.unknown()),
  l: z.optional(z.unknown()),
  e: z.optional(z.unknown()),
  exercise: z.optional(textParam(80)),
});

export interface LabSearch {
  m?: string;
  exercise?: string;
  [param: string]: string | number | undefined;
}
export interface SparkSearch {
  m: string;
  [param: string]: string | number | undefined;
}

const invalid = (path: string, message: string, input: unknown): Error => {
  const error = new Error(message) as Error & { issues: z.core.$ZodIssue[] };
  error.issues = [{ code: 'custom', path: [path], message, input }];
  return error;
};

export function parseLabSearch(raw: Record<string, unknown>): LabSearch {
  const parsed = labSearchSchema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw invalid(String(issue?.path.join('.') ?? 'url'), issue?.message ?? 'URL invalide.', raw);
  }
  const base = parsed.data;
  if (base.m && !findMechanism(base.m)) {
    throw invalid('m', `Mécanisme inconnu dans l’URL : ${base.m}.`, base.m);
  }
  if (base.exercise && !isLabExerciseId(base.exercise)) {
    throw invalid('exercise', `Exercice inconnu dans l’URL : ${base.exercise}.`, base.exercise);
  }
  const result: LabSearch = {
    ...(base.m ? { m: base.m } : {}),
    ...(base.exercise ? { exercise: base.exercise } : {}),
  };
  const def = base.m ? findMechanism(base.m) : undefined;
  const params: readonly { id: string; min?: number; max?: number }[] = def?.params ?? [
    { id: 'r' },
    { id: 'l' },
    { id: 'e' },
  ];
  for (const param of params) {
    const value = numericParam.safeParse(raw[param.id]);
    if (!value.success) {
      if (raw[param.id] === undefined) continue;
      throw invalid(param.id, `Valeur numérique invalide pour ${param.id}.`, raw[param.id]);
    }
    if (value.data === undefined) continue;
    if (
      (param.min !== undefined && value.data < param.min) ||
      (param.max !== undefined && value.data > param.max)
    ) {
      throw invalid(param.id, `Valeur hors bornes pour ${param.id} : ${value.data}.`, value.data);
    }
    result[param.id] = value.data;
  }
  return result;
}

export function tryParseLabSearch(
  raw: Record<string, unknown>,
): { ok: true; value: LabSearch } | { ok: false; error: Error } {
  try {
    return { ok: true, value: parseLabSearch(raw) };
  } catch (error) {
    if (error instanceof Error) return { ok: false, error };
    throw error;
  }
}

/** URL du laboratoire : les dimensions du mécanisme et l'exercice actif restent partageables. */
export function labSearchFor(project: LabProject): LabSearch {
  const mechanismId = project.projectMeta.mechanismId ?? 'bielle-manivelle';
  const def = findMechanism(mechanismId);
  if (!def) throw new Error(`Mécanisme inconnu : ${mechanismId}.`);
  const values: Record<string, string | number | undefined> = { m: def.id };
  if (project.projectMeta.exerciseId) values.exercise = project.projectMeta.exerciseId;
  for (const param of def.params) {
    const value = project.projectMeta.params[param.id];
    if (typeof value === 'number' && Number.isFinite(value)) values[param.id] = value;
  }
  return parseLabSearch(values);
}

/** URL SI-Spark : uniquement m et les paramètres déclarés par ce mécanisme. */
export function sparkSearchFor(project: LabProject): SparkSearch {
  const mechanismId = project.projectMeta.mechanismId ?? 'bielle-manivelle';
  const def = findMechanism(mechanismId);
  if (!def) throw new Error(`Mécanisme inconnu : ${mechanismId}.`);
  const search: SparkSearch = { m: def.id };
  for (const param of def.params) {
    const value = project.projectMeta.params[param.id];
    if (typeof value === 'number' && Number.isFinite(value)) search[param.id] = value;
  }
  return search;
}

/** Applique une URL SI-Spark à un projet sans modifier les autres paramètres du projet. */
export function projectFromSparkSearch(project: LabProject, raw: Record<string, unknown>): LabProject {
  const search = parseLabSearch(raw);
  const mechanismId = search.m ?? project.projectMeta.mechanismId ?? 'bielle-manivelle';
  const def = findMechanism(mechanismId);
  if (!def) throw new Error(`Mécanisme inconnu : ${mechanismId}.`);
  const params: Params = { ...defaultParams(def), ...project.projectMeta.params };
  for (const param of def.params) {
    const value = search[param.id];
    if (typeof value === 'number' && Number.isFinite(value)) params[param.id] = value;
  }
  const supported = Object.fromEntries(
    def.params.map((param) => [param.id, params[param.id] ?? param.default]),
  );
  return {
    ...project,
    projectMeta: {
      ...project.projectMeta,
      mechanismId: def.id,
      params: supported,
      ...(search.exercise ? { exerciseId: search.exercise } : {}),
    },
  };
}
