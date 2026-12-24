import * as z from 'zod/mini';

export const NODE_KINDS = [
  'trigger',
  'agent',
  'model',
  'memory',
  'tool',
  'condition',
  'output',
  'external',
] as const;
export type NodeKind = (typeof NODE_KINDS)[number];

/** Les sous-nœuds alimentent un agent par un port dédié ; `main` transporte les données. */
export const SLOTS = ['main', 'model', 'memory', 'tool'] as const;
export type Slot = (typeof SLOTS)[number];

export const WorkflowNode = z.object({
  id: z.string().check(z.minLength(1), z.maxLength(80)),
  kind: z.enum(NODE_KINDS),
  /** Identifiant dans le catalogue, ou `external` pour un nœud importé non exécutable. */
  ref: z.string().check(z.minLength(1), z.maxLength(80)),
  label: z.string().check(z.minLength(1), z.maxLength(120)),
  position: z.object({ x: z.number(), y: z.number() }),
  config: z._default(z.record(z.string(), z.string()), {}),
});
export type WorkflowNode = z.infer<typeof WorkflowNode>;

export const WorkflowEdge = z.object({
  id: z.string().check(z.minLength(1), z.maxLength(200)),
  source: z.string(),
  target: z.string(),
  slot: z.enum(SLOTS),
  branch: z.optional(z.enum(['true', 'false'])),
});
export type WorkflowEdge = z.infer<typeof WorkflowEdge>;

export const Workflow = z
  .object({
    id: z.string().check(z.regex(/^[a-z0-9-]{1,64}$/)),
    name: z.string().check(z.minLength(1), z.maxLength(120)),
    description: z.string().check(z.maxLength(400)),
    credit: z.optional(z.object({ author: z.string(), source: z.string(), license: z.string() })),
    nodes: z.array(WorkflowNode).check(z.minLength(1), z.maxLength(120)),
    edges: z.array(WorkflowEdge).check(z.maxLength(400)),
  })
  .check(
    z.superRefine((w, ctx) => {
      const ids = new Set(w.nodes.map((n) => n.id));
      if (ids.size !== w.nodes.length)
        ctx.addIssue({ code: 'custom', message: 'Identifiant de nœud en double.' });
      for (const e of w.edges)
        if (!ids.has(e.source) || !ids.has(e.target))
          ctx.addIssue({ code: 'custom', message: `Arête ${e.id} : nœud inconnu.` });
    }),
  );
export type Workflow = z.infer<typeof Workflow>;

export interface StepResult {
  nodeId: string;
  label: string;
  status: 'success' | 'error' | 'skipped';
  /** Temps de calcul mesuré, hors ralenti d'affichage. */
  ms: number;
  summary: string;
  data: unknown;
  /** Sous-nœuds réellement utilisés pendant l'étape. */
  used: string[];
}

export interface RunMetrics {
  mechanismId: string | null;
  mechanism: string;
  S: number;
  L: number;
  m: number;
  h: number;
  space: string;
}

export interface WorkflowRun {
  id: string;
  workflowId: string;
  startedAt: string;
  input: string;
  status: 'success' | 'error';
  ms: number;
  steps: StepResult[];
  report: string[];
  metrics: RunMetrics | null;
  /** Lien vers SI-Spark ouvrant le modèle obtenu, quand il vient de la bibliothèque. */
  modelLink: { id: string; params: Record<string, number> } | null;
}
