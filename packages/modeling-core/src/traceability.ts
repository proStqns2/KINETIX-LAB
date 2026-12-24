import type { LabEdge, LabProject } from './schema';

export interface TraceabilityRow {
  requirementId: string;
  blockId: string;
  relation: LabEdge['kind'];
  edgeId: string;
}

const TRACE_RELATIONS = new Set<LabEdge['kind']>([
  'satisfy',
  'verify',
  'deriveReqt',
  'refine',
  'trace',
  'allocate',
]);

/** Index dérivé à la demande ; il n'est jamais dupliqué dans le projet persisté. */
export function traceabilityIndex(project: LabProject): TraceabilityRow[] {
  const requirements = new Set(
    project.nodes.filter((node) => node.kind === 'requirement').map((node) => node.id),
  );
  const blocks = new Set(
    project.nodes
      .filter((node) => node.kind === 'block' || node.kind === 'interfaceBlock')
      .map((node) => node.id),
  );
  return project.edges.flatMap((edge) => {
    if (!TRACE_RELATIONS.has(edge.kind)) return [];
    const requirementId = requirements.has(edge.source)
      ? edge.source
      : requirements.has(edge.target)
        ? edge.target
        : null;
    const blockId = blocks.has(edge.source) ? edge.source : blocks.has(edge.target) ? edge.target : null;
    return requirementId && blockId ? [{ requirementId, blockId, relation: edge.kind, edgeId: edge.id }] : [];
  });
}

export interface ComplianceScore {
  validated: number;
  total: number;
  percent: number | null;
  label: string;
}

export function complianceScore(results: readonly { passed: boolean }[]): ComplianceScore {
  const total = results.length;
  const validated = results.filter((result) => result.passed).length;
  if (total === 0) return { validated: 0, total: 0, percent: null, label: 'Aucun objectif actif' };
  const percent = Math.round((validated / total) * 100);
  return { validated, total, percent, label: `${validated}/${total} objectifs validés · ${percent} %` };
}
