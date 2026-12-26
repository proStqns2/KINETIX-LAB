import type { Joint } from '@kinetix/domain-kinematics';
import { defaultParams, findMechanism } from '@kinetix/domain-kinematics';
import type { LabProject } from '@kinetix/modeling-core';
import { LabProject as LabProjectSchema } from '@kinetix/modeling-core';
import type { CircuitSpec, ControlConfig } from '@kinetix/science-core/schemas';
import { CircuitSpecSchema, ControlConfigSchema } from '@kinetix/science-core/schemas';
import { temporal } from 'zundo';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CadModel } from '@/shared/cad/model';
import { parseCadModel } from '@/shared/cad/model';
import { parseProjectJointSet, validateProjectJointSet } from '@/shared/project/joints';
import {
  createDefaultProject,
  type KinetixProject,
  normalizeProjectMechanism,
  type ProjectMechanism,
  type ProjectSnapshot,
  type ProjectTp,
  parseKinetixProject,
  projectDataOf,
  resolveProjectModel,
  type ScienceMode,
  type SciencePrecision,
  type WorkflowStep,
} from '@/shared/project/model';

interface ProjectState {
  project: KinetixProject;
  setProject: (project: KinetixProject) => void;
  importProject: (input: unknown) => void;
  updateMetadata: (patch: Partial<Pick<KinetixProject['metadata'], 'title' | 'description'>>) => void;
  setPrecision: (precision: SciencePrecision) => void;
  setMode: (mode: ScienceMode) => void;
  setWorkflowStep: (step: WorkflowStep) => void;
  setMechanism: (model: ProjectMechanism) => void;
  setSysml: (project: LabProject) => void;
  setCircuit: (spec: CircuitSpec) => void;
  setControl: (config: ControlConfig) => void;
  setCad: (model: CadModel) => void;
  setTp: (patch: Partial<ProjectTp>) => void;
  setJointSet: (mechanismId: string, joints: readonly Joint[]) => void;
  addSnapshot: (name: string) => string;
  restoreSnapshot: (id: string) => void;
  removeSnapshot: (id: string) => void;
  reset: () => void;
}

let snapshotSequence = 0;
const timestamp = () => new Date().toISOString();
const touched = (project: KinetixProject): KinetixProject => ({
  ...project,
  metadata: { ...project.metadata, updatedAt: timestamp() },
});

function mechanismForSysml(model: ProjectMechanism, current: LabProject): LabProject {
  if ('spec' in model) return current;
  return {
    ...current,
    projectMeta: { ...current.projectMeta, mechanismId: model.id, params: { ...model.params } },
  };
}

/** Document unique, persisté et annulable ; les adaptateurs des anciens ateliers le synchronisent. */
export const useProject = create<ProjectState>()(
  temporal(
    persist(
      (set, get) => ({
        project: createDefaultProject(),
        setProject: (input) => {
          const project = parseKinetixProject(input);
          const mechanism = normalizeProjectMechanism(project.models.mechanism);
          set({ project: { ...project, models: { ...project.models, mechanism } } });
        },
        importProject: (input) => {
          const value = typeof input === 'string' ? JSON.parse(input) : input;
          get().setProject(value);
        },
        updateMetadata: (patch) =>
          set((state) => ({
            project: touched({
              ...state.project,
              metadata: { ...state.project.metadata, ...patch },
            }),
          })),
        setPrecision: (precision) => {
          if (![2, 3, 4, 6].includes(precision))
            throw new Error('Précision attendue : 2, 3, 4 ou 6 chiffres.');
          set((state) => ({ project: touched({ ...state.project, precision }) }));
        },
        setMode: (mode) => set((state) => ({ project: touched({ ...state.project, mode }) })),
        setWorkflowStep: (workflowStep) =>
          set((state) => ({ project: touched({ ...state.project, workflowStep }) })),
        setMechanism: (input) => {
          const mechanism = normalizeProjectMechanism(input);
          set((state) => ({
            project: touched({
              ...state.project,
              models: {
                ...state.project.models,
                mechanism,
                sysml: mechanismForSysml(mechanism, state.project.models.sysml),
              },
            }),
          }));
        },
        setSysml: (input) => {
          const sysml = LabProjectSchema.parse(input);
          set((state) => {
            const current = state.project.models.mechanism;
            let mechanism = current;
            if (!('spec' in current) && sysml.projectMeta.mechanismId) {
              const def = findMechanism(sysml.projectMeta.mechanismId);
              if (def) {
                mechanism = normalizeProjectMechanism({
                  id: def.id,
                  params: { ...defaultParams(def), ...sysml.projectMeta.params },
                });
              }
            }
            return {
              project: touched({
                ...state.project,
                models: { ...state.project.models, mechanism, sysml },
              }),
            };
          });
        },
        setCircuit: (spec) =>
          set((state) => ({
            project: touched({
              ...state.project,
              models: { ...state.project.models, circuit: CircuitSpecSchema.parse(spec) },
            }),
          })),
        setControl: (config) =>
          set((state) => ({
            project: touched({
              ...state.project,
              models: { ...state.project.models, control: ControlConfigSchema.parse(config) },
            }),
          })),
        setCad: (model) =>
          set((state) => ({
            project: touched({
              ...state.project,
              models: { ...state.project.models, cad: parseCadModel(model) },
            }),
          })),
        setTp: (patch) =>
          set((state) => ({
            project: touched({
              ...state.project,
              models: { ...state.project.models, tp: { ...state.project.models.tp, ...patch } },
            }),
          })),
        setJointSet: (mechanismId, input) => {
          const joints = parseProjectJointSet(input);
          const current = get().project.models.mechanism;
          const def =
            !('spec' in current) && current.id === mechanismId
              ? resolveProjectModel(current).def
              : findMechanism(mechanismId);
          if (!def) throw new Error(`Mécanisme inconnu : ${mechanismId}.`);
          const params =
            !('spec' in current) && current.id === mechanismId
              ? resolveProjectModel(current).params
              : defaultParams(def);
          const problem = def.check(params);
          if (problem) throw new Error(problem);
          const invalid = validateProjectJointSet(def.at(params, def.driver(params).min), joints);
          if (invalid) throw new Error(invalid);
          set((state) => ({
            project: touched({
              ...state.project,
              models: {
                ...state.project.models,
                jointSets: { ...state.project.models.jointSets, [mechanismId]: joints },
              },
            }),
          }));
        },
        addSnapshot: (name) => {
          const label = name.trim();
          if (!label) throw new Error('Le nom du snapshot est vide.');
          snapshotSequence += 1;
          const snapshot: ProjectSnapshot = {
            id: `snapshot-${Date.now().toString(36)}-${snapshotSequence.toString(36)}`,
            name: label,
            createdAt: timestamp(),
            data: projectDataOf(get().project),
          };
          set((state) => ({
            project: touched({
              ...state.project,
              snapshots: [...state.project.snapshots, snapshot].slice(-50),
            }),
          }));
          return snapshot.id;
        },
        restoreSnapshot: (id) => {
          const snapshot = get().project.snapshots.find((item) => item.id === id);
          if (!snapshot) throw new Error(`Snapshot inconnu : ${id}.`);
          set((state) => ({
            project: touched({
              ...snapshot.data,
              metadata: { ...snapshot.data.metadata, updatedAt: timestamp() },
              snapshots: state.project.snapshots,
            }),
          }));
        },
        removeSnapshot: (id) =>
          set((state) => ({
            project: touched({
              ...state.project,
              snapshots: state.project.snapshots.filter((item) => item.id !== id),
            }),
          })),
        reset: () => set({ project: createDefaultProject() }),
      }),
      {
        name: 'kinetix-project',
        version: 1,
        partialize: (state) => ({ project: state.project }),
        merge: (persisted, current) => {
          const candidate = (persisted as { project?: unknown } | undefined)?.project;
          if (!candidate) return current;
          try {
            const project = parseKinetixProject(candidate);
            const mechanism = normalizeProjectMechanism(project.models.mechanism);
            return { ...current, project: { ...project, models: { ...project.models, mechanism } } };
          } catch {
            return current;
          }
        },
      },
    ),
    {
      limit: 80,
      partialize: (state) => ({ project: state.project }),
      equality: (a, b) => a.project === b.project,
    },
  ),
);
