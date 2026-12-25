import { catalogEntry } from './catalog';
import type { Slot, Workflow, WorkflowEdge, WorkflowNode } from './schema';

const node = (id: string, ref: string, x: number, y: number, label?: string): WorkflowNode => {
  const entry = catalogEntry(ref);
  if (!entry) throw new Error(`Référence inconnue : ${ref}`);
  return { id, ref, kind: entry.kind, label: label ?? entry.label, position: { x, y }, config: {} };
};
const link = (
  source: string,
  target: string,
  slot: Slot = 'main',
  branch?: 'true' | 'false',
): WorkflowEdge => ({
  id: `${source}-${target}-${slot}${branch ? `-${branch}` : ''}`,
  source,
  target,
  slot,
  ...(branch ? { branch } : {}),
});

/** Interprète et ses trois sous-nœuds, disposés sous l'agent. */
const interpreter = (x: number, model = 'model.local') => ({
  nodes: [
    node('interprete', 'agent.interpreter', x, 80),
    node('ip-model', model, x - 88, 250),
    node('ip-memory', 'memory.session', x + 40, 250),
    node('ip-tool', 'tool.library', x + 168, 250),
  ],
  edges: [
    link('ip-model', 'interprete', 'model'),
    link('ip-memory', 'interprete', 'memory'),
    link('ip-tool', 'interprete', 'tool'),
  ],
});
const kinematics = (x: number) => ({
  nodes: [
    node('cinematicien', 'agent.kinematics', x, 80),
    node('ci-model', 'model.local', x + 40, 250),
    node('ci-tool', 'tool.solver', x + 168, 250),
  ],
  edges: [link('ci-model', 'cinematicien', 'model'), link('ci-tool', 'cinematicien', 'tool')],
});

const start = node('declencheur', 'trigger.prompt', 0, 92);

function interpretation(): Workflow {
  const a = interpreter(204);
  return {
    id: 'interprete',
    name: "Interprète d'énoncé",
    description:
      "Reconnaît un mécanisme dans une phrase et en lit les dimensions. Refuse ce qu'il ne connaît pas.",
    nodes: [start, ...a.nodes, node('rapport', 'output.report', 456, 92)],
    edges: [link('declencheur', 'interprete'), ...a.edges, link('interprete', 'rapport')],
  };
}

function mobility(id: string, name: string, description: string, model?: string): Workflow {
  const a = interpreter(204, model);
  const b = kinematics(460);
  return {
    id,
    name,
    description,
    nodes: [start, ...a.nodes, ...b.nodes, node('rapport', 'output.report', 712, 92)],
    edges: [
      link('declencheur', 'interprete'),
      ...a.edges,
      link('interprete', 'cinematicien'),
      ...b.edges,
      link('cinematicien', 'rapport'),
    ],
  };
}

function isostatism(): Workflow {
  const base = mobility(
    'isostatisme',
    'Isostaticien',
    'Calcule h dans l’espace, puis cherche les liaisons à libérer pour obtenir un montage isostatique.',
  );
  return {
    ...base,
    nodes: [
      ...base.nodes.filter((n) => n.id !== 'rapport'),
      node('condition', 'condition.hyperstatic', 712, 92),
      node('isostaticien', 'agent.isostatic', 932, 190),
      node('is-model', 'model.local', 912, 360),
      node('is-tool', 'tool.isostatic', 1040, 360),
      node('rapport', 'output.report', 1184, 92),
    ],
    edges: [
      ...base.edges.filter((e) => e.target !== 'rapport'),
      link('cinematicien', 'condition'),
      link('condition', 'isostaticien', 'main', 'true'),
      link('condition', 'rapport', 'main', 'false'),
      link('is-model', 'isostaticien', 'model'),
      link('is-tool', 'isostaticien', 'tool'),
      link('isostaticien', 'rapport'),
    ],
  };
}

const audit: Workflow = {
  id: 'auditeur',
  name: 'Auditeur de référence',
  description:
    'Recalcule les douze mécanismes de référence et compare S, L, m et h aux valeurs établies à la main.',
  nodes: [
    start,
    node('auditeur', 'agent.auditor', 204, 80),
    node('au-model', 'model.local', 184, 250),
    node('au-tool', 'tool.reference', 312, 250),
    node('rapport', 'output.report', 456, 92),
  ],
  edges: [
    link('declencheur', 'auditeur'),
    link('au-model', 'auditeur', 'model'),
    link('au-tool', 'auditeur', 'tool'),
    link('auditeur', 'rapport'),
  ],
};

export const TEMPLATES: readonly Workflow[] = [
  mobility(
    'mobilite',
    'Cinématicien',
    'De la phrase au résultat : reconnaît le mécanisme, puis calcule m et h par le rang du système.',
  ),
  isostatism(),
  interpretation(),
  audit,
  mobility(
    'generateur-ia',
    'Générateur IA',
    "Même chaîne que le Cinématicien, avec l'IA serveur en renfort quand l'énoncé sort de la bibliothèque.",
    'model.server',
  ),
];

export const findTemplate = (id: string): Workflow | undefined => TEMPLATES.find((t) => t.id === id);
export const webhookPath = (id: string): string => `/api/agents/${id}/run`;
export const usesServer = (w: Workflow): boolean => w.nodes.some((n) => catalogEntry(n.ref)?.server);
