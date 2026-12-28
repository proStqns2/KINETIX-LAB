import {
  defaultParams,
  findMechanism,
  type MechanismDef,
  type Params,
  sanitizeParams,
} from '@kinetix/domain-kinematics';
import { emptyProject, type LabProject, LabProject as LabProjectSchema } from '@kinetix/modeling-core';
import { CONTROL_PRESETS, type ControlConfig, DEFAULT_CONTROL_CONFIG } from '@kinetix/science-core/control';
import { type CircuitSpec, CircuitSpecSchema, ControlConfigSchema } from '@kinetix/science-core/schemas';
import { MechanismSpec, type MechanismSpec as MechanismSpecData } from '@kinetix/spark-core';
import { definitionFromSpec } from '@kinetix/spark-core/spec-model';
import { z } from 'zod';
import { type CadModel, CadModelSchema, DEFAULT_MODEL, parseCadModel } from '@/shared/cad/model';
import { ProjectJointSchema } from './joints';

export const SCIENCE_PRECISIONS = [2, 3, 4, 6] as const;
export type SciencePrecision = (typeof SCIENCE_PRECISIONS)[number];
export type ScienceMode = 'etudiant' | 'ingenieur';
export const WORKFLOW_STEPS = ['specifier', 'modeliser', 'construire', 'asservir', 'valider'] as const;
export type WorkflowStep = (typeof WORKFLOW_STEPS)[number];

const finite = z.number().finite();
const identifier = z.string().trim().min(1).max(80);
const params = z.record(z.string(), finite);

/** Les deux formes déjà utilisées par SI-Spark : bibliothèque ou modèle sémantique validé. */
export const ProjectMechanismSchema = z.union([
  z.object({ id: identifier, params }).strict(),
  z.object({ spec: MechanismSpec, provenance: z.string().max(240) }).strict(),
]);
export type ProjectMechanism = z.infer<typeof ProjectMechanismSchema>;
export type ProjectMechanismModel = ProjectMechanism;

export const ProjectUnitsSchema = z.object({
  length: z.literal('m'),
  mass: z.literal('kg'),
  time: z.literal('s'),
  angle: z.literal('rad'),
  force: z.literal('N'),
  energy: z.literal('J'),
});
export type ProjectUnits = z.infer<typeof ProjectUnitsSchema>;

const ProjectTpEntrySchema = z.object({
  measurement: z.number().finite().nonnegative().nullable(),
  conclusion: z.string().max(4000),
});
export const ProjectTpSchema = z.object({
  id: z.enum(['tp01', 'tp02', 'tp03', 'tp04', 'tp05', 'tp06']),
  measurement: z.number().finite().nonnegative().nullable(),
  conclusion: z.string().max(4000),
  /** Historique des TP ouverts ; les champs du dessus restent la sélection courante. */
  entries: z
    .record(z.string(), ProjectTpEntrySchema)
    .refine((value) => Object.keys(value).length <= 6, 'Six entrées TP au maximum.')
    .optional(),
});
export type ProjectTp = z.infer<typeof ProjectTpSchema>;

export const ProjectModelsSchema = z.object({
  mechanism: ProjectMechanismSchema,
  sysml: LabProjectSchema,
  circuit: CircuitSpecSchema,
  control: ControlConfigSchema,
  cad: CadModelSchema,
  tp: ProjectTpSchema,
  /** Ensembles de liaisons édités, indexés par identifiant de mécanisme. */
  jointSets: z.record(z.string(), z.array(ProjectJointSchema).max(100)),
});
export type ProjectModels = z.infer<typeof ProjectModelsSchema>;

export const ProjectDataSchema = z.object({
  format: z.literal('kinetix-project'),
  version: z.literal(1),
  metadata: z.object({
    id: identifier,
    title: z.string().trim().min(1).max(120),
    description: z.string().max(2000),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  }),
  units: ProjectUnitsSchema,
  precision: z.union([z.literal(2), z.literal(3), z.literal(4), z.literal(6)]),
  mode: z.enum(['etudiant', 'ingenieur']),
  workflowStep: z.enum(WORKFLOW_STEPS),
  models: ProjectModelsSchema,
});
export type ProjectData = z.infer<typeof ProjectDataSchema>;

export const ProjectSnapshotSchema = z.object({
  id: identifier,
  name: z.string().trim().min(1).max(100),
  createdAt: z.string().datetime(),
  data: ProjectDataSchema,
});
export type ProjectSnapshot = z.infer<typeof ProjectSnapshotSchema>;

export const KinetixProjectSchema = ProjectDataSchema.extend({
  snapshots: z.array(ProjectSnapshotSchema).max(50),
});
export type KinetixProject = z.infer<typeof KinetixProjectSchema>;

export function resolveProjectModel(model: ProjectMechanism): { def: MechanismDef; params: Params } {
  if ('spec' in model) return { def: definitionFromSpec(model.spec), params: {} };
  const def = findMechanism(model.id);
  if (!def) throw new Error(`Mécanisme inconnu : ${model.id}.`);
  return { def, params: sanitizeParams(def, model.params) };
}

export function normalizeProjectMechanism(model: ProjectMechanism): ProjectMechanism {
  if ('spec' in model) return { spec: MechanismSpec.parse(model.spec), provenance: model.provenance };
  const def = findMechanism(model.id);
  if (!def) throw new Error(`Mécanisme inconnu : ${model.id}.`);
  return { id: def.id, params: sanitizeParams(def, model.params) };
}

export function projectDataOf(project: KinetixProject): ProjectData {
  const { snapshots: _snapshots, ...data } = project;
  return data;
}

export function createDefaultProject(now = () => new Date().toISOString()): KinetixProject {
  const timestamp = now();
  const mechanism = {
    id: 'bielle-manivelle',
    params: defaultParams(findMechanism('bielle-manivelle') as MechanismDef),
  };
  const sysml = emptyProject();
  const circuit: CircuitSpec = CircuitSpecSchema.parse({
    kind: 'rlc-low',
    voltage: 10,
    resistance: 20,
    inductance: 0.1,
    capacitance: 0.00001,
    frequency: 159.155,
  });
  const control: ControlConfig =
    CONTROL_PRESETS.find((preset) => preset.id === DEFAULT_CONTROL_CONFIG.system)?.config ??
    DEFAULT_CONTROL_CONFIG;
  return {
    format: 'kinetix-project',
    version: 1,
    metadata: {
      id: 'projet-kinetix',
      title: 'Système mécatronique · Work & Build',
      description:
        'Projet local interconnectant spécification, modélisation, CAO, asservissement et validation.',
      createdAt: timestamp,
      updatedAt: timestamp,
    },
    units: { length: 'm', mass: 'kg', time: 's', angle: 'rad', force: 'N', energy: 'J' },
    precision: 3,
    mode: 'etudiant',
    workflowStep: 'specifier',
    models: {
      mechanism,
      sysml,
      circuit,
      control,
      cad: parseCadModel(DEFAULT_MODEL),
      tp: { id: 'tp01', measurement: null, conclusion: '', entries: {} },
      jointSets: {},
    },
    snapshots: [],
  };
}

export function parseKinetixProject(input: unknown): KinetixProject {
  const result = KinetixProjectSchema.safeParse(input);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new Error(
      `Document KinetixProject invalide${issue ? ` (${issue.path.join('.') || 'racine'} : ${issue.message})` : '.'}`,
    );
  }
  return result.data;
}

export function serializeKinetixProject(project: KinetixProject): string {
  return `${JSON.stringify(parseKinetixProject(project), null, 2)}\n`;
}

export type { CadModel, CircuitSpec, ControlConfig, LabProject, MechanismSpecData };
