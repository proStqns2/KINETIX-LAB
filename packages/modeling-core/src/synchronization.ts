import {
  defaultParams,
  equivalenceClasses,
  findMechanism,
  type MechanismDef,
  normalizeMechanism,
  type Params,
} from '@kinetix/domain-kinematics';
import { z } from 'zod';
import { type LabEdge, type LabNode, type LabProject, LabProject as LabProjectSchema } from './schema';

/** Entrées déterministes de la passerelle : aucune géométrie inventée par l’IA. */
export const IsoSyncSchema = z.object({
  schemaVersion: z.literal(1),
  mechanismId: z.string().regex(/^[A-Za-z0-9_-]{1,80}$/),
  params: z.record(z.string(), z.number().finite()).default({}),
  thetaDeg: z.number().finite().min(-720).max(720).optional(),
  thetaRad: z.number().finite().optional(),
});
export type IsoSyncInput = z.infer<typeof IsoSyncSchema>;

export interface SyncReport {
  nodes: number;
  edges: number;
  requirements: number;
  warnings: string[];
  empty: boolean;
}

const safeId = (value: string): string => value.replace(/[^A-Za-z0-9_-]/g, '-').slice(0, 64);

const blockNode = (group: ReturnType<typeof equivalenceClasses>[number], index: number): LabNode => ({
  id: `iso-block-${safeId(group.id)}`,
  kind: 'block',
  name: `${group.id} — ${group.name}`,
  position: { x: 80 + (index % 3) * 220, y: 80 + Math.floor(index / 3) * 150 },
  stereotype: group.ground ? 'bâti' : 'solide',
  attributes: group.members.map((member) => ({
    name: member.id,
    type: 'solide rigide',
    visibility: 'public',
  })),
});

/**
 * Convertit la pose courante d’un mécanisme de bibliothèque en blocs et classes.
 * Les nœuds/arêtes ISO sont remplacés ; les éléments manuels conservés ne sont
 * gardés que si leurs extrémités existent encore.
 */
export function mechanismToProject(
  def: MechanismDef,
  params: Params = defaultParams(def),
  current?: LabProject,
): LabProject {
  const problem = def.check(params);
  if (problem) throw new Error(problem);
  const state = def.at(params, def.driver(params).min);
  const normalized = normalizeMechanism(state);
  const classes = equivalenceClasses(state);
  const classByBody = new Map<string, string>();
  for (const group of classes) {
    for (const member of group.members) classByBody.set(member.id, `iso-block-${safeId(group.id)}`);
  }
  const nodes: LabNode[] = classes.map(blockNode);
  const edges: LabEdge[] = normalized.joints.flatMap((joint) => {
    const source = classByBody.get(joint.bodies[0]);
    const target = classByBody.get(joint.bodies[1]);
    if (!source || !target || source === target) return [];
    return [
      {
        id: `iso-joint-${safeId(joint.id)}`,
        kind: 'association' as const,
        source,
        target,
        label: `${joint.id} · ${joint.name ?? joint.type}`,
        flow: 'énergie' as const,
      },
    ];
  });
  const requirementId = `req-${safeId(def.id)}`;
  nodes.push({
    id: requirementId,
    kind: 'requirement',
    name: `Cinématique — ${def.name}`,
    text: `Vérifier la mobilité et la continuité cinématique de ${def.name}.`,
    position: { x: 80, y: 420 },
  });
  for (const node of nodes.filter((item) => item.kind === 'block' && item.stereotype !== 'bâti')) {
    edges.push({ id: `iso-satisfy-${node.id}`, kind: 'satisfy', source: requirementId, target: node.id });
  }

  const previousNodes = current?.nodes ?? [];
  const previousEdges = current?.edges ?? [];
  const generatedNodeIds = new Set(nodes.map((node) => node.id));
  const retainedNodes = previousNodes.filter(
    (node) => !node.id.startsWith('iso-') && !node.id.startsWith('req-') && !generatedNodeIds.has(node.id),
  );
  const allNodes = [...nodes, ...retainedNodes];
  const allIds = new Set(allNodes.map((node) => node.id));
  const retainedEdges = previousEdges.filter(
    (edge) =>
      !edge.id.startsWith('iso-') &&
      !edge.id.startsWith('iso-satisfy-') &&
      allIds.has(edge.source) &&
      allIds.has(edge.target),
  );
  const project: LabProject = {
    ...(current ?? {
      projectMeta: {
        id: 'iso-synchronise',
        title: def.name,
        mechanismId: def.id,
        params: {},
        domain: 'mécatronique' as const,
        level: 'lycée-SI' as const,
        mode: 'sysml' as const,
        analysisMode: def.space,
      },
    }),
    projectMeta: {
      ...(current?.projectMeta ?? {
        id: 'iso-synchronise',
        domain: 'mécatronique' as const,
        level: 'lycée-SI' as const,
        mode: 'sysml' as const,
        analysisMode: def.space,
      }),
      title: def.name,
      mechanismId: def.id,
      params: { ...params },
      mode: 'sysml',
      analysisMode: def.space,
    },
    nodes: allNodes,
    edges: [...edges, ...retainedEdges],
  };
  return project;
}

/** Valide puis applique une synchronisation ISO → SysML au magasin unique. */
export function applyIsoSync(
  project: LabProject,
  input: unknown,
): { project: LabProject; report: SyncReport } {
  const parsed = IsoSyncSchema.parse(input);
  const def = findMechanism(parsed.mechanismId);
  if (!def) throw new Error(`Mécanisme ISO inconnu : ${parsed.mechanismId}.`);
  const params = { ...defaultParams(def), ...parsed.params };
  const next = mechanismToProject(def, params, project);
  const theta =
    parsed.thetaDeg ?? (parsed.thetaRad === undefined ? undefined : (parsed.thetaRad * 180) / Math.PI);
  if (theta !== undefined) {
    const driver = def.driver(params);
    if (theta < driver.min || theta > driver.max)
      throw new Error(`θ₁ hors plage [${driver.min}, ${driver.max}] ${driver.unit}.`);
    next.projectMeta.params = { ...next.projectMeta.params, thetaDeg: theta };
  }
  return {
    project: next,
    report: {
      nodes: next.nodes.length,
      edges: next.edges.length,
      requirements: next.nodes.filter((node) => node.kind === 'requirement').length,
      warnings: [],
      empty: next.nodes.length === 0,
    },
  };
}

/** Réparation bornée : identifiants uniques et extrémités valides, sans inventer de nœud. */
export function repairProject(input: LabProject): { project: LabProject; repairs: string[] } {
  const parsed = LabProjectSchema.parse(input);
  const repairs: string[] = [];
  const nodes: LabNode[] = [];
  const nodeIds = new Set<string>();
  for (const node of parsed.nodes) {
    if (nodeIds.has(node.id)) {
      repairs.push(`Nœud dupliqué retiré : ${node.id}`);
      continue;
    }
    nodeIds.add(node.id);
    nodes.push(node);
  }
  const edges: LabEdge[] = [];
  const edgeIds = new Set<string>();
  const relations = new Set<string>();
  for (const edge of parsed.edges) {
    const relation = `${edge.source}:${edge.target}:${edge.kind}`;
    if (!nodeIds.has(edge.source) || !nodeIds.has(edge.target)) {
      repairs.push(`Arête orpheline retirée : ${edge.id}`);
      continue;
    }
    if (edge.source === edge.target || relations.has(relation) || edgeIds.has(edge.id)) {
      repairs.push(`Arête dupliquée ou réflexive retirée : ${edge.id}`);
      continue;
    }
    edgeIds.add(edge.id);
    relations.add(relation);
    edges.push(edge);
  }
  return { project: { ...parsed, nodes, edges }, repairs };
}

/** Export de la provenance ISO, sans prétendre reconstruire une géométrie absente. */
export function projectToIso(project: LabProject): {
  mechanismId: string;
  params: Record<string, number>;
  thetaDeg: number | null;
  joints: Array<{ id: string; type: string }>;
} {
  return {
    mechanismId: project.projectMeta.mechanismId ?? '',
    params: { ...project.projectMeta.params },
    thetaDeg:
      typeof project.projectMeta.params.thetaDeg === 'number' ? project.projectMeta.params.thetaDeg : null,
    joints: project.edges
      .filter((edge) => edge.id.startsWith('iso-joint-'))
      .map((edge) => ({
        id: edge.id.slice('iso-joint-'.length),
        type: edge.label?.split(' · ')[1] ?? 'liaison',
      })),
  };
}
