import * as z from 'zod/mini';
import {
  type NodeKind,
  type Slot,
  type Workflow,
  type WorkflowEdge,
  type WorkflowNode,
  Workflow as WorkflowSchema,
} from './schema';

const N8nWorkflow = z.object({
  name: z.optional(z.string()),
  nodes: z
    .array(
      z.object({
        name: z.string().check(z.minLength(1), z.maxLength(120)),
        type: z.string().check(z.maxLength(200)),
        position: z.array(z.number()).check(z.length(2)),
      }),
    )
    .check(z.minLength(1), z.maxLength(200)),
  connections: z.record(
    z.string(),
    z.record(z.string(), z.array(z.nullable(z.array(z.object({ node: z.string() }))))),
  ),
});

const SLOT_OF: Record<string, Slot> = {
  main: 'main',
  ai_languageModel: 'model',
  ai_memory: 'memory',
  ai_tool: 'tool',
};

const slug = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .slice(0, 60)
    .replace(/^-+|-+$/g, '') || 'import';

export const isN8nWorkflow = (json: unknown): boolean => N8nWorkflow.safeParse(json).success;

/**
 * Convertit un workflow n8n en lecture seule. Les paramètres ne sont PAS repris : ils peuvent
 * contenir des identifiants ou des secrets, et ces nœuds ne s'exécutent pas ici.
 */
export function importN8n(json: unknown): Workflow {
  const source = N8nWorkflow.parse(json);
  const nodes = source.nodes.filter((n) => !n.type.endsWith('.stickyNote'));
  if (nodes.length === 0) throw new Error('le fichier ne contient aucun nœud exploitable.');
  const known = new Set(nodes.map((n) => n.name));
  const kinds = new Map<string, NodeKind>();
  const edges: WorkflowEdge[] = [];

  for (const [from, outputs] of Object.entries(source.connections)) {
    if (!known.has(from)) continue;
    for (const [type, ports] of Object.entries(outputs)) {
      const slot = SLOT_OF[type] ?? 'tool';
      for (const target of ports.flatMap((p) => p ?? [])) {
        if (!known.has(target.node)) continue;
        const id = `${from}-${target.node}-${slot}`;
        if (edges.some((e) => e.id === id)) continue;
        edges.push({ id, source: from, target: target.node, slot });
        if (slot !== 'main') {
          kinds.set(from, slot);
          if (!kinds.has(target.node)) kinds.set(target.node, 'agent');
        }
      }
    }
  }

  const minX = Math.min(...nodes.map((n) => n.position[0] as number));
  const minY = Math.min(...nodes.map((n) => n.position[1] as number));
  const result: Workflow = {
    id: slug(source.name ?? 'import-n8n'),
    name: source.name ?? 'Workflow n8n importé',
    description: 'Workflow n8n importé en lecture seule.',
    nodes: nodes.map(
      (n): WorkflowNode => ({
        id: n.name,
        kind: kinds.get(n.name) ?? (/trigger|webhook/i.test(n.type) ? 'trigger' : 'external'),
        ref: 'external',
        label: n.name,
        position: { x: (n.position[0] as number) - minX, y: (n.position[1] as number) - minY },
        config: { type: n.type.replace(/^.*\./, '') },
      }),
    ),
    edges,
  };
  return WorkflowSchema.parse(result);
}
