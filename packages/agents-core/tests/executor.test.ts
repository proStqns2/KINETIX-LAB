import type { SparkResponse } from '@kinetix/spark-core';
import { describe, expect, it } from 'vitest';
import {
  casesFor,
  evaluateWorkflow,
  executeWorkflow,
  findTemplate,
  importN8n,
  isN8nWorkflow,
  N8N_TEMPLATES,
  TEMPLATES,
  validateWorkflow,
  Workflow,
} from '../src/index';

const get = (id: string) => findTemplate(id) as Workflow;

describe('modèles de workflow', () => {
  it.each(TEMPLATES.map((t) => [t.id, t] as const))('%s : schéma valide et exécutable', (_, t) => {
    expect(Workflow.safeParse(t).success).toBe(true);
    expect(validateWorkflow(t)).toEqual([]);
  });
});

describe('exécution', () => {
  it('calcule réellement m et h depuis une phrase', async () => {
    const run = await executeWorkflow(get('mobilite'), 'bielle-manivelle');
    expect(run.status).toBe('success');
    expect(run.metrics).toMatchObject({ mechanismId: 'bielle-manivelle', S: 4, L: 4, m: 1, h: 0 });
    expect(run.steps.map((s) => s.status)).toEqual(['success', 'success', 'success', 'success']);
  });

  it('suit la branche hyperstatique et propose un montage', async () => {
    const run = await executeWorkflow(get('isostatisme'), 'bielle-manivelle');
    expect(run.report.at(-1)).toContain('Montage isostatique trouvé');
  });

  it("saute l'isostaticien quand h = 0 dans l'espace", async () => {
    const run = await executeWorkflow(get('isostatisme'), 'came et poussoir');
    expect(run.steps.find((s) => s.nodeId === 'isostaticien')?.status).toBe('skipped');
    expect(run.steps.find((s) => s.nodeId === 'rapport')?.status).toBe('success');
  });

  it('la mémoire de session permet de modifier le modèle précédent', async () => {
    const memory = {};
    await executeWorkflow(get('mobilite'), 'bielle-manivelle, bielle 120 mm', { memory });
    const run = await executeWorkflow(get('mobilite'), 'passe la bielle à 200 mm', { memory });
    expect(run.modelLink).toMatchObject({ id: 'bielle-manivelle', params: { l: 200, r: 40 } });
  });

  it('un agent privé de son outil bloque le lancement avec un message utile', async () => {
    const w = get('mobilite');
    const broken = { ...w, edges: w.edges.filter((e) => e.source !== 'ci-tool') };
    expect(validateWorkflow(broken)).toEqual(["« Cinématicien » : reliez l'outil Solveur SVD."]);
    await expect(executeWorkflow(broken, 'cardan')).rejects.toThrow('Solveur SVD');
  });

  it('arrête le flux et marque la suite « non exécuté » sur un énoncé inconnu', async () => {
    const run = await executeWorkflow(get('mobilite'), 'un grille-pain');
    expect(run.status).toBe('error');
    expect(run.steps.map((s) => s.status)).toEqual(['success', 'error', 'skipped', 'skipped']);
  });

  it("n'appelle l'IA serveur que si la bibliothèque ne suffit pas", async () => {
    let calls = 0;
    const askServer = async (): Promise<SparkResponse> => {
      calls++;
      return { ok: false, reason: 'not_configured', upstreamStatus: null, message: 'Aucune clé.' };
    };
    await executeWorkflow(get('generateur-ia'), 'cardan', { askServer });
    expect(calls).toBe(0);
    const run = await executeWorkflow(get('generateur-ia'), 'un grille-pain', { askServer });
    expect(calls).toBe(1);
    expect(run.steps[1]?.summary).toContain('Aucune clé.');
  });
});

describe('évaluations', () => {
  it('le Cinématicien réussit tous les énoncés, refus compris', async () => {
    const results = await evaluateWorkflow(get('mobilite'));
    expect(results.filter((r) => !r.ok)).toEqual([]);
    expect(results).toHaveLength(12);
  });
  it("l'Interprète est jugé sur le mécanisme reconnu, sans calcul", async () => {
    const results = await evaluateWorkflow(get('interprete'));
    expect(results.filter((r) => !r.ok)).toEqual([]);
  });
  it("écarte les cas sans objet : refus avec l'IA serveur, flux sans interprète", () => {
    expect(casesFor(get('generateur-ia'))).toHaveLength(11);
    expect(casesFor(get('auditeur'))).toEqual([]);
  });
});

describe('import n8n', () => {
  it('traduit les connexions IA en ports Model / Memory / Tool', () => {
    const w = N8N_TEMPLATES[0] as Workflow;
    expect(Workflow.safeParse(w).success).toBe(true);
    expect(w.nodes.filter((n) => n.kind === 'model')).toHaveLength(1);
    expect(w.nodes.filter((n) => n.kind === 'memory')).toHaveLength(1);
    expect(w.nodes.filter((n) => n.kind === 'tool')).toHaveLength(2);
    expect(validateWorkflow(w)[0]).toContain("ne s'exécute pas ici");
  });
  it('ne reprend jamais les paramètres, qui peuvent contenir des secrets', () => {
    const json = {
      nodes: [{ name: 'A', type: 'x.http', position: [0, 0], parameters: { token: 'sk-secret' } }],
      connections: {},
    };
    expect(isN8nWorkflow(json)).toBe(true);
    expect(JSON.stringify(importN8n(json))).not.toContain('sk-secret');
  });
  it('refuse une structure sans nœud exploitable', () => {
    const json = {
      name: 'Notes uniquement',
      nodes: [{ name: 'Note', type: 'n8n-nodes-base.stickyNote', position: [0, 0] }],
      connections: {},
    };
    expect(() => importN8n(json)).toThrow('aucun nœud exploitable');
  });
});
