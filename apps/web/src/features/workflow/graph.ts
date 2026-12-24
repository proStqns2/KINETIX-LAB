import {
  type CatalogEntry,
  catalogEntry,
  type NodeKind,
  type Slot,
  type StepResult,
  type Workflow,
  type WorkflowEdge,
  type WorkflowNode,
} from '@kinetix/agents-core';
import type { Connection, Edge, Node } from '@xyflow/react';

export type NodeStatus = StepResult['status'] | 'running' | 'idle';
export interface NodeData extends Record<string, unknown> {
  node: WorkflowNode;
  status: NodeStatus;
  /** Ports de l'agent encore vides alors qu'ils sont obligatoires. */
  missing: Slot[];
}
export type FlowNode = Node<NodeData, 'step' | 'resource'>;

const RESOURCES: readonly NodeKind[] = ['model', 'memory', 'tool'];
export const isResource = (kind: NodeKind): boolean => RESOURCES.includes(kind);

const missingSlots = (workflow: Workflow, node: WorkflowNode): Slot[] =>
  (catalogEntry(node.ref)?.requires ?? [])
    .filter(({ slot, refs }) => {
      const sources = workflow.edges
        .filter((e) => e.target === node.id && e.slot === slot)
        .map((e) => e.source);
      return !workflow.nodes.some((n) => sources.includes(n.id) && refs.includes(n.ref));
    })
    .map((r) => r.slot);

/** Reconstruit les nœuds affichés en gardant sélection et mesures déjà connues. */
export const toFlowNodes = (
  workflow: Workflow,
  status: ReadonlyMap<string, NodeStatus>,
  previous: readonly FlowNode[],
): FlowNode[] =>
  workflow.nodes.map((node) => ({
    ...previous.find((p) => p.id === node.id),
    id: node.id,
    type: isResource(node.kind) ? 'resource' : 'step',
    position: node.position,
    data: { node, status: status.get(node.id) ?? 'idle', missing: missingSlots(workflow, node) },
  }));

export const toFlowEdges = (workflow: Workflow, status: ReadonlyMap<string, NodeStatus>): Edge[] =>
  workflow.edges.map((e) => {
    const active =
      status.get(e.target) === 'running' || (e.slot !== 'main' && status.get(e.target) === 'success');
    const travelled = status.get(e.source) === 'success' && status.get(e.target) === 'success';
    return {
      id: e.id,
      source: e.source,
      target: e.target,
      sourceHandle: e.slot === 'main' ? (e.branch ?? 'main') : 'resource',
      targetHandle: e.slot,
      animated: status.get(e.target) === 'running',
      style: {
        stroke: travelled ? 'var(--k-ok)' : active ? 'var(--k-accent)' : 'var(--k-line-strong)',
        strokeWidth: 1.75,
        ...(e.slot === 'main' ? {} : { strokeDasharray: '4 4' }),
      },
    };
  });

/** Règles de câblage : un port n'accepte que les nœuds de son type. */
export function connect(workflow: Workflow, c: Connection | Edge): Workflow | null {
  const source = workflow.nodes.find((n) => n.id === c.source);
  const target = workflow.nodes.find((n) => n.id === c.target);
  const slot = (c.targetHandle ?? 'main') as Slot;
  if (!source || !target || source.id === target.id) return null;
  if (isResource(source.kind) ? source.kind !== slot : slot !== 'main') return null;
  if (slot !== 'main' && !(target.kind === 'agent')) return null;
  const branch = c.sourceHandle === 'true' || c.sourceHandle === 'false' ? c.sourceHandle : undefined;
  const id = `${source.id}-${target.id}-${slot}${branch ? `-${branch}` : ''}`;
  if (workflow.edges.some((e) => e.id === id)) return null;
  const edge: WorkflowEdge = {
    id,
    source: source.id,
    target: target.id,
    slot,
    ...(branch ? { branch } : {}),
  };
  // Un agent n'a qu'un modèle et qu'une mémoire : le nouveau remplace l'ancien.
  const single = slot === 'model' || slot === 'memory';
  const kept = workflow.edges.filter((e) => !(single && e.target === target.id && e.slot === slot));
  return { ...workflow, edges: [...kept, edge] };
}

export function addNode(
  workflow: Workflow,
  entry: CatalogEntry,
  position: { x: number; y: number },
): Workflow {
  const base = entry.ref.replace('.', '-');
  let n = 1;
  while (workflow.nodes.some((node) => node.id === `${base}-${n}`)) n += 1;
  const node: WorkflowNode = {
    id: `${base}-${n}`,
    kind: entry.kind,
    ref: entry.ref,
    label: entry.label,
    position: { x: Math.round(position.x), y: Math.round(position.y) },
    config: {},
  };
  return { ...workflow, nodes: [...workflow.nodes, node] };
}
