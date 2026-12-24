import {
  emptyProject,
  findExercise,
  LAB_EXERCISES,
  type LabEdge,
  type LabEdgeKind,
  type LabNode,
  type LabNodeKind,
  type LabProject,
  projectForExercise,
} from '@kinetix/modeling-core';
import { temporal } from 'zundo';
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

export interface ModelingState {
  project: LabProject;
  activeExerciseId: string;
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  hintLevel: number;
  setProject: (project: LabProject) => void;
  updateProject: (recipe: (draft: LabProject) => void) => void;
  setExercise: (id: string | null) => boolean;
  setParams: (params: Record<string, number>) => void;
  addNode: (kind: LabNodeKind, position?: { x: number; y: number }) => string | null;
  updateNode: (id: string, patch: Partial<LabNode>) => void;
  removeNode: (id: string) => void;
  addEdge: (kind: LabEdgeKind, source: string, target: string) => string | null;
  updateEdge: (id: string, patch: Partial<LabEdge>) => void;
  removeEdge: (id: string) => void;
  selectNode: (id: string | null) => void;
  selectEdge: (id: string | null) => void;
  setHintLevel: (level: number) => void;
}

let sequence = 0;
const nextId = (prefix: string): string => {
  sequence += 1;
  return `${prefix}-${Date.now().toString(36)}-${sequence.toString(36)}`;
};

const initialProject = emptyProject();

/** Un seul magasin pour le laboratoire ; Zundo ne rejoue que le modèle, pas la sélection. */
export const useModeling = create<ModelingState>()(
  temporal(
    immer((set, get) => ({
      project: initialProject,
      activeExerciseId: initialProject.projectMeta.exerciseId ?? LAB_EXERCISES[0]?.id ?? '',
      selectedNodeId: null,
      selectedEdgeId: null,
      hintLevel: 0,
      setProject: (project) =>
        set({
          project,
          activeExerciseId: project.projectMeta.exerciseId ?? '',
          selectedNodeId: null,
          selectedEdgeId: null,
        }),
      updateProject: (recipe) =>
        set((state) => {
          recipe(state.project);
          state.activeExerciseId = state.project.projectMeta.exerciseId ?? '';
        }),
      setExercise: (id) => {
        if (id === null) {
          set((state) => ({
            project: {
              ...state.project,
              projectMeta: { ...state.project.projectMeta, exerciseId: undefined },
            },
            activeExerciseId: '',
            selectedNodeId: null,
            selectedEdgeId: null,
            hintLevel: 0,
          }));
          return true;
        }
        const exercise = findExercise(id);
        if (!exercise) return false;
        set({
          project: projectForExercise(exercise),
          activeExerciseId: id,
          selectedNodeId: null,
          selectedEdgeId: null,
          hintLevel: 0,
        });
        return true;
      },
      setParams: (params) =>
        set((state) => ({
          project: {
            ...state.project,
            projectMeta: {
              ...state.project.projectMeta,
              params: { ...state.project.projectMeta.params, ...params },
            },
          },
        })),
      addNode: (kind, position = { x: 80, y: 80 }) => {
        const state = get();
        const id = nextId(kind);
        let number = state.project.nodes.length + 1;
        while (state.project.nodes.some((node) => node.name === `${kind} ${number}`)) number += 1;
        const node: LabNode = { id, kind, name: `${kind} ${number}`, position };
        set({ project: { ...state.project, nodes: [...state.project.nodes, node] }, selectedNodeId: id });
        return id;
      },
      updateNode: (id, patch) =>
        set((state) => ({
          project: {
            ...state.project,
            nodes: state.project.nodes.map((node) =>
              node.id === id ? { ...node, ...patch, id: node.id } : node,
            ),
          },
        })),
      removeNode: (id) =>
        set((state) => ({
          project: {
            ...state.project,
            nodes: state.project.nodes.filter((node) => node.id !== id),
            edges: state.project.edges.filter((edge) => edge.source !== id && edge.target !== id),
          },
          selectedNodeId: state.selectedNodeId === id ? null : state.selectedNodeId,
        })),
      addEdge: (kind, source, target) => {
        const state = get();
        if (
          !state.project.nodes.some((node) => node.id === source) ||
          !state.project.nodes.some((node) => node.id === target)
        ) {
          return null;
        }
        if (
          source === target ||
          state.project.edges.some(
            (edge) => edge.source === source && edge.target === target && edge.kind === kind,
          )
        ) {
          return null;
        }
        const id = nextId('edge');
        const edge: LabEdge = { id, kind, source, target };
        set({ project: { ...state.project, edges: [...state.project.edges, edge] }, selectedEdgeId: id });
        return id;
      },
      updateEdge: (id, patch) =>
        set((state) => ({
          project: {
            ...state.project,
            edges: state.project.edges.map((edge) =>
              edge.id === id ? { ...edge, ...patch, id: edge.id } : edge,
            ),
          },
        })),
      removeEdge: (id) =>
        set((state) => ({
          project: { ...state.project, edges: state.project.edges.filter((edge) => edge.id !== id) },
          selectedEdgeId: state.selectedEdgeId === id ? null : state.selectedEdgeId,
        })),
      selectNode: (id) => set({ selectedNodeId: id, selectedEdgeId: null }),
      selectEdge: (id) => set({ selectedEdgeId: id, selectedNodeId: null }),
      setHintLevel: (level) => set({ hintLevel: Math.max(0, Math.min(level, 10)) }),
    })),
    {
      limit: 80,
      partialize: (state) => ({ project: state.project, activeExerciseId: state.activeExerciseId }),
      equality: (a, b) => a.project === b.project && a.activeExerciseId === b.activeExerciseId,
    },
  ),
);
