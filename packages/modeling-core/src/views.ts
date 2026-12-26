import type { LabEdgeKind, LabNodeKind, LabProject } from './schema';

export interface LabViewDefinition {
  id: string;
  label: string;
  description: string;
  nodeKinds: readonly LabNodeKind[];
  edgeKinds: readonly LabEdgeKind[];
}

/** Les vues partagent un seul projet ; seule leur lecture est filtrée. */
export const LAB_VIEWS = [
  {
    id: 'bdd',
    label: 'BDD · Blocs',
    description: 'Vue d’ensemble des blocs, types, contraintes et ports.',
    nodeKinds: ['block', 'interfaceBlock', 'valueType', 'constraintBlock', 'port'],
    edgeKinds: ['composition', 'aggregation', 'binding', 'allocate', 'dependency'],
  },
  {
    id: 'bdd-interne',
    label: 'IBD · Blocs internes',
    description: 'Interfaces, ports et flux entre les blocs.',
    nodeKinds: ['block', 'interfaceBlock', 'port'],
    edgeKinds: ['flow', 'binding', 'allocate', 'composition', 'aggregation'],
  },
  {
    id: 'exigences',
    label: 'REQ · Exigences',
    description: 'Exigences, blocs et relations de traçabilité.',
    nodeKinds: ['requirement', 'block', 'interfaceBlock'],
    edgeKinds: ['satisfy', 'verify', 'deriveReqt', 'refine', 'trace', 'allocate'],
  },
  {
    id: 'cas-utilisation',
    label: 'UC · Cas d’utilisation',
    description: 'Acteurs, cas d’utilisation et relations UML.',
    nodeKinds: ['actor', 'useCase'],
    edgeKinds: ['association', 'include', 'extend', 'generalization'],
  },
  {
    id: 'sequences',
    label: 'SEQ · Séquences',
    description: 'Lignes de vie et messages entre objets.',
    nodeKinds: ['lifeline', 'class'],
    edgeKinds: ['message'],
  },
  {
    id: 'activites',
    label: 'ACT · Activités',
    description: 'Actions, états et flux d’activité.',
    nodeKinds: ['activityAction', 'state', 'port'],
    edgeKinds: ['flow', 'transition', 'dependency'],
  },
  {
    id: 'etats',
    label: 'STM · États',
    description: 'États UML et transitions événementielles.',
    nodeKinds: ['umlState', 'state'],
    edgeKinds: ['transition', 'generalization'],
  },
  {
    id: 'parametres',
    label: 'PAR · Paramètres',
    description: 'Exigences, blocs, contraintes et relations paramétriques.',
    nodeKinds: ['requirement', 'block', 'interfaceBlock', 'valueType', 'constraintBlock'],
    edgeKinds: ['satisfy', 'verify', 'deriveReqt', 'refine', 'trace', 'binding', 'association', 'flow'],
  },
] as const satisfies readonly LabViewDefinition[];

export type LabView = (typeof LAB_VIEWS)[number]['id'];

export function viewHasNode(view: LabViewDefinition, kind: LabNodeKind): boolean {
  return (view.nodeKinds as readonly LabNodeKind[]).includes(kind);
}

export function viewHasEdge(view: LabViewDefinition, kind: LabEdgeKind): boolean {
  return (view.edgeKinds as readonly LabEdgeKind[]).includes(kind);
}

export function isLabView(value: string): value is LabView {
  return LAB_VIEWS.some((view) => view.id === value);
}

export function projectForView(project: LabProject, view: LabView): LabProject {
  const definition = LAB_VIEWS.find((item) => item.id === view);
  if (!definition) throw new Error(`Vue de diagramme inconnue : ${view}.`);
  const nodes = project.nodes.filter((node) => viewHasNode(definition, node.kind));
  const ids = new Set(nodes.map((node) => node.id));
  return {
    ...project,
    nodes,
    edges: project.edges.filter(
      (edge) => ids.has(edge.source) && ids.has(edge.target) && viewHasEdge(definition, edge.kind),
    ),
  };
}
