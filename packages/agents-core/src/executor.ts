import { plural, type SparkResponse } from '@kinetix/spark-core';
import { catalogEntry } from './catalog';
import { HANDLERS, type Payload, type SessionMemory } from './handlers';
import type { StepResult, Workflow, WorkflowEdge, WorkflowNode, WorkflowRun } from './schema';

export interface RunOptions {
  memory?: SessionMemory;
  askServer?: (prompt: string) => Promise<SparkResponse>;
  /** Pause d'affichage entre deux nœuds, exclue des durées mesurées. */
  paceMs?: number;
  onStart?: (nodeId: string) => void;
  onStep?: (step: StepResult) => void;
}

/** Problèmes qui empêchent l'exécution, détectés avant de lancer quoi que ce soit. */
export function validateWorkflow(workflow: Workflow): string[] {
  const problems: string[] = [];
  const external = workflow.nodes.filter((n) => n.kind === 'external' || !catalogEntry(n.ref));
  if (external.length > 0) {
    problems.push(
      `Ce workflow ne s'exécute pas ici : ${plural(external.length, 'nœud importé dépend', 'nœuds importés dépendent')} de services tiers.`,
    );
    return problems;
  }
  if (!workflow.nodes.some((n) => n.kind === 'trigger')) problems.push('Il manque un déclencheur.');
  for (const node of workflow.nodes) {
    const attached = attachedRefs(workflow, node.id);
    for (const need of catalogEntry(node.ref)?.requires ?? []) {
      if (!need.refs.some((ref) => attached.has(ref)))
        problems.push(`« ${node.label} » : reliez ${need.label}.`);
    }
  }
  if (mainOrder(workflow) === null) problems.push('Le flux principal contient une boucle.');
  return problems;
}

function attachedRefs(workflow: Workflow, nodeId: string): Set<string> {
  const sources = workflow.edges.filter((e) => e.target === nodeId && e.slot !== 'main').map((e) => e.source);
  return new Set(workflow.nodes.filter((n) => sources.includes(n.id)).map((n) => n.ref));
}

/** Tri topologique du flux principal ; `null` en cas de boucle. */
function mainOrder(workflow: Workflow): WorkflowNode[] | null {
  const main = workflow.edges.filter((e) => e.slot === 'main');
  const flow = workflow.nodes.filter((n) => !['model', 'memory', 'tool'].includes(n.kind));
  const pending = new Map(flow.map((n) => [n.id, main.filter((e) => e.target === n.id).length]));
  const order: WorkflowNode[] = [];
  const ready = flow.filter((n) => pending.get(n.id) === 0);
  while (ready.length > 0) {
    const node = ready.shift() as WorkflowNode;
    order.push(node);
    for (const e of main.filter((edge) => edge.source === node.id)) {
      const left = (pending.get(e.target) ?? 0) - 1;
      pending.set(e.target, left);
      const target = flow.find((n) => n.id === e.target);
      if (left === 0 && target) ready.push(target);
    }
  }
  return order.length === flow.length ? order : null;
}

/** Réunit les données des branches actives, sans dupliquer les lignes de rapport communes. */
function merge(payloads: Payload[], prompt: string): Payload {
  const merged: Payload = Object.assign({ prompt, report: [] }, ...payloads);
  merged.report = [...new Set(payloads.flatMap((p) => p.report))];
  return merged;
}

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

let counter = 0;

/** Exécute le flux nœud par nœud. Une erreur arrête le flux et reste visible dans l'exécution. */
export async function executeWorkflow(
  workflow: Workflow,
  input: string,
  options: RunOptions = {},
): Promise<WorkflowRun> {
  const problems = validateWorkflow(workflow);
  if (problems.length > 0) throw new Error(problems.join(' '));

  const memory = options.memory ?? {};
  const order = mainOrder(workflow) as WorkflowNode[];
  const active = new Map<string, Payload>();
  const steps: StepResult[] = [];
  let last: Payload = { prompt: input, report: [] };
  let failed = false;

  for (const node of order) {
    const incoming = workflow.edges.filter((e) => e.slot === 'main' && e.target === node.id);
    const live = incoming.filter((e) => active.has(e.id));
    if (failed || (node.kind !== 'trigger' && live.length === 0)) {
      record({
        nodeId: node.id,
        label: node.label,
        status: 'skipped',
        ms: 0,
        summary: 'Non exécuté.',
        data: null,
        used: [],
      });
      continue;
    }
    options.onStart?.(node.id);
    if (options.paceMs) await wait(options.paceMs);

    const resources = attachedRefs(workflow, node.id);
    const payload = merge(
      live.map((e) => active.get(e.id) as Payload),
      input,
    );
    const start = performance.now();
    try {
      const handler = HANDLERS[node.ref];
      if (!handler) throw new Error(`Nœud « ${node.ref} » inconnu.`);
      const out = await handler({ payload, resources, memory, askServer: options.askServer });
      last = out.payload;
      for (const edge of outgoing(workflow, node.id, out.branch)) active.set(edge.id, out.payload);
      record({
        nodeId: node.id,
        label: node.label,
        status: 'success',
        ms: performance.now() - start,
        summary: out.summary,
        data: out.data,
        used: usedNodes(workflow, node.id, out.used),
      });
    } catch (error) {
      failed = true;
      const summary = error instanceof Error ? error.message : String(error);
      record({
        nodeId: node.id,
        label: node.label,
        status: 'error',
        ms: performance.now() - start,
        summary,
        data: null,
        used: [],
      });
    }
  }

  function record(step: StepResult): void {
    steps.push(step);
    options.onStep?.(step);
  }

  const { model, mobility } = last;
  counter += 1;
  return {
    id: `run-${Date.now().toString(36)}-${counter}`,
    workflowId: workflow.id,
    startedAt: new Date().toISOString(),
    input,
    status: failed ? 'error' : 'success',
    ms: steps.reduce((sum, s) => sum + s.ms, 0),
    steps,
    report: last.report,
    metrics:
      mobility && model
        ? {
            mechanismId: model.def.id,
            mechanism: model.def.name,
            S: mobility.S,
            L: mobility.L,
            m: mobility.m,
            h: mobility.h,
            space: mobility.space,
          }
        : null,
    modelLink: model && model.def.params.length > 0 ? { id: model.def.id, params: model.params } : null,
  };
}

const outgoing = (workflow: Workflow, nodeId: string, branch?: 'true' | 'false'): WorkflowEdge[] =>
  workflow.edges.filter(
    (e) => e.source === nodeId && e.slot === 'main' && (branch === undefined || e.branch === branch),
  );

function usedNodes(workflow: Workflow, agentId: string, refs: string[]): string[] {
  return workflow.edges
    .filter((e) => e.target === agentId && e.slot !== 'main')
    .map((e) => workflow.nodes.find((n) => n.id === e.source))
    .filter((n): n is WorkflowNode => n !== undefined && refs.includes(n.ref))
    .map((n) => n.id);
}
