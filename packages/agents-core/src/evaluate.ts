import { executeWorkflow, type RunOptions } from './executor';
import type { Workflow } from './schema';
import { usesServer } from './templates';

export interface EvalCase {
  id: string;
  prompt: string;
  /** `null` : l'agent doit refuser l'énoncé au lieu d'inventer. */
  expected: { mechanism: string; m: number; h: number } | null;
}

/** Énoncés rédigés sans reprendre mot pour mot les noms de la bibliothèque. */
export const EVAL_CASES: readonly EvalCase[] = [
  {
    id: 'piston',
    prompt: 'Le piston d’un compresseur, manivelle 30 mm, bielle 110 mm',
    expected: { mechanism: 'bielle-manivelle', m: 1, h: 0 },
  },
  {
    id: 'combinaison',
    prompt: 'Une manivelle entraîne une bielle',
    expected: { mechanism: 'bielle-manivelle', m: 1, h: 0 },
  },
  {
    id: 'essuie-glace',
    prompt: 'Mécanisme d’essuie-glace avec un balancier de 90 mm',
    expected: { mechanism: 'quatre-barres', m: 1, h: 0 },
  },
  { id: 'robot', prompt: 'Un robot plan à deux pivots', expected: { mechanism: 'bras-2r', m: 2, h: 0 } },
  {
    id: 'dessin',
    prompt: 'Agrandir un dessin par homothétie',
    expected: { mechanism: 'pantographe', m: 2, h: 0 },
  },
  { id: 'serrage', prompt: 'Serrage par vis au pas de 4 mm', expected: { mechanism: 'etau', m: 1, h: 4 } },
  {
    id: 'transmission',
    prompt: 'Transmission par croisillon entre deux arbres concourants',
    expected: { mechanism: 'cardan', m: 1, h: 3 },
  },
  {
    id: 'benne',
    prompt: 'La benne d’un camion levée par vérin',
    expected: { mechanism: 'verin-chape', m: 1, h: 0 },
  },
  {
    id: 'soupape',
    prompt: 'Commande de soupape par excentrique',
    expected: { mechanism: 'came-poussoir', m: 1, h: 0 },
  },
  {
    id: 'reducteur',
    prompt: 'Réducteur planétaire à 3 satellites',
    expected: { mechanism: 'train-epicycloidal', m: 1, h: 2 },
  },
  {
    id: 'lave-linge',
    prompt: 'Le tambour d’un lave-linge entraîné par courroie',
    expected: { mechanism: 'machine-a-laver', m: 1, h: 0 },
  },
  { id: 'refus', prompt: 'Un grille-pain connecté', expected: null },
];

export interface EvalResult extends EvalCase {
  obtained: string;
  ok: boolean;
  ms: number;
}

/**
 * Cas applicables à un flux. Le refus attendu ne vaut que pour un flux purement local : avec l'IA
 * serveur, un énoncé hors bibliothèque est légitimement traité.
 */
export function casesFor(workflow: Workflow): readonly EvalCase[] {
  if (!workflow.nodes.some((n) => n.ref === 'agent.interpreter')) return [];
  return usesServer(workflow) ? EVAL_CASES.filter((c) => c.expected) : EVAL_CASES;
}

export async function evaluateWorkflow(workflow: Workflow, options: RunOptions = {}): Promise<EvalResult[]> {
  const computes = workflow.nodes.some((n) => n.ref === 'agent.kinematics');
  const results: EvalResult[] = [];
  for (const c of casesFor(workflow)) {
    const run = await executeWorkflow(workflow, c.prompt, { ...options, memory: {} });
    const refused = run.status === 'error';
    const id = run.modelLink?.id;
    const got = run.metrics;
    results.push({
      ...c,
      obtained: refused ? 'refus' : got ? `${id}, m = ${got.m}, h = ${got.h}` : `${id}`,
      ok: c.expected
        ? id === c.expected.mechanism && (!computes || (got?.m === c.expected.m && got.h === c.expected.h))
        : refused,
      ms: run.ms,
    });
  }
  return results;
}
