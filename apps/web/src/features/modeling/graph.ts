import type { Diagnostic, LabEdge, LabNode, LabProject } from '@kinetix/modeling-core';
import type { Connection, Edge, Node } from '@xyflow/react';

export interface ModelingNodeData extends Record<string, unknown> {
  node: LabNode;
  invalid: boolean;
}
export type ModelingFlowNode = Node<ModelingNodeData, 'modeling'>;

export const NODE_LABELS: Record<LabNode['kind'], string> = {
  requirement: 'Exigence',
  block: 'Bloc',
  interfaceBlock: 'Interface bloc',
  valueType: 'Type de valeur',
  constraintBlock: 'Contrainte',
  activityAction: 'Action',
  state: 'État',
  port: 'Port',
  actor: 'Acteur',
  useCase: 'Cas d’utilisation',
  class: 'Classe',
  lifeline: 'Ligne de vie',
  umlState: 'État UML',
};

export const EDGE_LABELS: Record<LabEdge['kind'], string> = {
  satisfy: 'satisfy',
  verify: 'verify',
  deriveReqt: 'deriveReqt',
  refine: 'refine',
  trace: 'trace',
  allocate: 'allocate',
  composition: 'composition',
  aggregation: 'aggregation',
  flow: 'flow',
  binding: 'binding',
  transition: 'transition',
  association: 'association',
  include: 'include',
  extend: 'extend',
  generalization: 'generalization',
  dependency: 'dependency',
  message: 'message',
};

export function toFlowNodes(
  project: LabProject,
  diagnostics: readonly Diagnostic[],
  selectedNodeId: string | null = null,
): ModelingFlowNode[] {
  const invalid = new Set(
    diagnostics.filter((item) => item.severity === 'error').flatMap((item) => item.nodeIds),
  );
  return project.nodes.map((node) => ({
    id: node.id,
    type: 'modeling',
    position: node.position,
    selected: node.id === selectedNodeId,
    data: { node, invalid: invalid.has(node.id) },
  }));
}

export function toFlowEdges(project: LabProject, selectedEdgeId: string | null): Edge[] {
  return project.edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    label: edge.label || EDGE_LABELS[edge.kind],
    selected: edge.id === selectedEdgeId,
    style: {
      stroke:
        edge.kind === 'transition' || edge.kind === 'message' ? 'var(--k-accent)' : 'var(--k-line-strong)',
      strokeWidth: 1.5,
      ...(edge.kind === 'dependency' || edge.kind === 'trace' ? { strokeDasharray: '5 4' } : {}),
    },
  }));
}

export function canConnect(project: LabProject, connection: Pick<Connection, 'source' | 'target'>): boolean {
  if (!connection.source || !connection.target || connection.source === connection.target) return false;
  return (
    project.nodes.some((node) => node.id === connection.source) &&
    project.nodes.some((node) => node.id === connection.target)
  );
}
