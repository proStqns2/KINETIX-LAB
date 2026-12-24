import type { LabEdge, LabNode, LabProject } from '@kinetix/modeling-core';
import type { ElkNode } from 'elkjs/lib/elk-api';

export type LayoutMode = LabProject['projectMeta']['mode'];
export interface LayoutRequest {
  requestId: string;
  mode: LayoutMode;
  nodes: Pick<LabNode, 'id' | 'kind'>[];
  edges: Pick<LabEdge, 'id' | 'source' | 'target'>[];
}
export interface LayoutSuccess {
  requestId: string;
  positions: Record<string, { x: number; y: number }>;
}
export interface LayoutFailure {
  requestId: string;
  error: string;
}
export type LayoutResponse = LayoutSuccess | LayoutFailure;

export const LAYOUT_STRATEGIES: Record<LayoutMode, string> = {
  sysml: 'layered',
  uml: 'force',
  hybride: 'layered',
};

export function strategyFor(mode: LayoutMode): string {
  return LAYOUT_STRATEGIES[mode];
}

const size = (kind: LabNode['kind']): { width: number; height: number } => {
  if (kind === 'requirement') return { width: 190, height: 86 };
  if (kind === 'lifeline') return { width: 120, height: 180 };
  if (kind === 'umlState' || kind === 'state') return { width: 150, height: 76 };
  return { width: 180, height: 76 };
};

/** Conversion sans coordonnées IA : ELK reçoit uniquement la topologie et des dimensions fixes. */
export function toElkGraph(request: LayoutRequest): ElkNode {
  return {
    id: 'root',
    layoutOptions: {
      'elk.algorithm': strategyFor(request.mode),
      'elk.direction': request.mode === 'hybride' ? 'DOWN' : 'RIGHT',
      'elk.spacing.nodeNode': '36',
      'elk.layered.spacing.nodeNodeBetweenLayers': '72',
      'elk.force.iterations': '250',
    },
    children: request.nodes.map((node) => ({ id: node.id, ...size(node.kind) })),
    edges: request.edges.map((edge) => ({
      id: edge.id,
      sources: [edge.source],
      targets: [edge.target],
    })),
  };
}

export function gridLayout(nodes: readonly { id: string }[]): Record<string, { x: number; y: number }> {
  return Object.fromEntries(
    nodes.map((node, index) => [node.id, { x: 40 + (index % 4) * 230, y: 40 + Math.floor(index / 4) * 130 }]),
  );
}
