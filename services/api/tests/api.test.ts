import { MODULES } from '@kinetix/lab-registry';
import { ModuleCatalogSchema } from '@kinetix/lab-registry/contracts';
import { ModelingAiResponse } from '@kinetix/modeling-core';
import { AiHealth, ProjectDiagnosticResponse, SparkResponse, VersionInfo } from '@kinetix/spark-core';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { type ApiConfig, readConfig } from '../src/config';
import { request } from './request';

const KEY = 'cle-de-test-jamais-exposee';
const SPEC = {
  name: 'Trois barres',
  summary: 'Triangle',
  space: 'plan',
  bodies: [
    { id: 'b0', name: 'Bâti', ground: true },
    { id: 'b1', name: 'Barre', ground: false },
  ],
  joints: [{ id: 'A', type: 'pivot', a: 'b0', b: 'b1', point: [0, 0, 0], axis: [0, 0, 1] }],
};
const geminiReply = (text: string) =>
  Response.json({
    steps: [{ type: 'thought' }, { type: 'model_output', content: [{ type: 'text', text }] }],
  });

function setup(
  reply: (call: number, init: RequestInit) => Response | Promise<Response>,
  over: Partial<ApiConfig> = {},
) {
  const calls: { url: string; init: RequestInit }[] = [];
  const clock = { now: 1_800_000_000_000 };
  const app = createApp(
    { ...readConfig({ GEMINI_API_KEY: KEY }), perMinute: 100, ...over },
    {
      now: () => clock.now,
      log: () => {},
      fetch: (async (url: string, init: RequestInit) => {
        calls.push({ url, init });
        return reply(calls.length, init);
      }) as typeof fetch,
    },
  );
  const ask = async (prompt = 'un mécanisme inédit') => {
    const res = await request(app, '/api/ai/spark', { method: 'POST', body: JSON.stringify({ prompt }) });
    return { status: res.status, body: SparkResponse.parse(await res.json()) };
  };
  const askModeling = async (prompt = 'propose une exigence') => {
    const res = await request(app, '/api/ai/modeling', {
      method: 'POST',
      body: JSON.stringify({ prompt, mode: 'sysml', mechanismId: 'bielle-manivelle' }),
    });
    return { status: res.status, body: ModelingAiResponse.parse(await res.json()) };
  };
  const health = async () => AiHealth.parse(await (await request(app, '/api/ai/health')).json());
  const askDiagnostic = async (prompt = 'Relis ce diagnostic') => {
    const res = await request(app, '/api/diagnostic', {
      method: 'POST',
      body: JSON.stringify({ prompt, context: 'circuit: avertissement déterministe' }),
    });
    return { status: res.status, body: ProjectDiagnosticResponse.parse(await res.json()) };
  };
  return { app, ask, askModeling, askDiagnostic, health, calls, clock };
}

describe('routes de base', () => {
  const app = createApp(readConfig({}));
  it('/api/version respecte son contrat', async () => {
    const res = await request(app, '/api/version');
    expect(VersionInfo.safeParse(await res.json()).success).toBe(true);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });
  it('une route inconnue répond 404 en JSON, jamais en silence', async () => {
    const res = await request(app, '/api/nexiste-pas');
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'not_found', path: '/api/nexiste-pas' });
  });
  it('conserve les erreurs 400 d’un JSON malformé sur chaque contrat', async () => {
    const spark = await request(app, '/api/ai/spark', { method: 'POST', body: '{bad' });
    expect(spark.status).toBe(400);
    expect(SparkResponse.parse(await spark.json())).toMatchObject({ ok: false, reason: 'invalid_request' });

    const modeling = await request(app, '/api/ai/modeling', { method: 'POST', body: '{bad' });
    expect(modeling.status).toBe(400);
    expect(ModelingAiResponse.parse(await modeling.json())).toMatchObject({
      ok: false,
      reason: 'invalid_request',
    });

    const diagnostic = await request(app, '/api/diagnostic', { method: 'POST', body: '{bad' });
    expect(diagnostic.status).toBe(400);
    expect(await diagnostic.json()).toEqual({ error: 'invalid_request' });

    const agent = await request(app, '/api/agents/mobilite/run', { method: 'POST', body: '{bad' });
    expect(agent.status).toBe(400);
    expect(await agent.json()).toEqual({ error: 'invalid_request', expected: { input: 'texte' } });
  });
  it('/api/modules expose le catalogue public avec son contrat', async () => {
    const res = await request(app, '/api/modules');
    expect(res.status).toBe(200);
    const catalog = ModuleCatalogSchema.parse(await res.json());
    expect(catalog.modules).toEqual(MODULES);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });
  it('sans clé : état « non configuré » et 503 explicite', async () => {
    expect((await (await request(app, '/api/ai/health')).json()).state).toBe('not_configured');
    const res = await request(app, '/api/ai/spark', {
      method: 'POST',
      body: JSON.stringify({ prompt: 'test' }),
    });
    expect(res.status).toBe(503);
    expect((await res.json()).reason).toBe('not_configured');
    const modeling = await request(app, '/api/ai/modeling', {
      method: 'POST',
      body: JSON.stringify({ prompt: 'test', mode: 'sysml', mechanismId: 'bielle-manivelle' }),
    });
    expect(modeling.status).toBe(503);
    expect(ModelingAiResponse.parse(await modeling.json())).toMatchObject({
      ok: false,
      reason: 'not_configured',
    });
  });
});

describe('appel Gemini', () => {
  it('envoie la clé en en-tête, jamais dans l’URL, et valide le modèle reçu', async () => {
    const { ask, calls, health } = setup(() => geminiReply(JSON.stringify(SPEC)));
    expect((await health()).state).toBe('unverified');
    const { status, body } = await ask();
    expect(status).toBe(200);
    expect(body).toMatchObject({ ok: true, provider: 'gemini', model: 'gemini-4-hydrogen', attempts: 1 });
    expect(calls[0]?.url).toBe('https://generativelanguage.googleapis.com/v1beta/interactions');
    expect(calls[0]?.url).not.toContain(KEY);
    const sent = JSON.parse(String(calls[0]?.init.body));
    expect(sent).toMatchObject({ store: false, generation_config: { thinking_level: 'low' } });
    expect(sent.response_format).toMatchObject({ type: 'text', mime_type: 'application/json' });
    expect((await health()).state).toBe('operational');
  });

  it('transmet une image en contenu multimodal au fournisseur', async () => {
    const { app, calls } = setup(() => geminiReply(JSON.stringify(SPEC)));
    const res = await request(app, '/api/ai/spark/image', {
      method: 'POST',
      body: JSON.stringify({
        prompt: 'Analyse ce schéma de mécanisme',
        image: { data: 'aGVsbG8=', mimeType: 'image/png' },
      }),
    });
    expect(res.status).toBe(200);
    const sent = JSON.parse(String(calls[0]?.init.body));
    expect(sent.input).toEqual([
      { type: 'text', text: 'Analyse ce schéma de mécanisme' },
      { type: 'image', data: 'aGVsbG8=', mime_type: 'image/png' },
    ]);
  });

  it('refuse un format d’image non pris en charge avant tout appel', async () => {
    const { app, calls } = setup(() => geminiReply(JSON.stringify(SPEC)));
    const res = await request(app, '/api/ai/spark/image', {
      method: 'POST',
      body: JSON.stringify({
        prompt: 'Analyse cette image',
        image: { data: 'aGVsbG8=', mimeType: 'image/gif' },
      }),
    });
    expect(res.status).toBe(400);
    expect(calls).toHaveLength(0);
  });

  it('fait corriger une sortie invalide, puis abandonne après 3 essais', async () => {
    const recovers = setup((n) => geminiReply(n < 3 ? '{"name":"x"}' : JSON.stringify(SPEC)));
    expect((await recovers.ask()).body).toMatchObject({ ok: true, attempts: 3 });
    expect(JSON.parse(String(recovers.calls[1]?.init.body)).input).toContain('invalide');

    const fails = setup(() => geminiReply('pas du json'));
    expect(await fails.ask()).toMatchObject({ status: 502, body: { reason: 'invalid_output' } });
    expect(fails.calls).toHaveLength(3);
  });

  it('interrompt un fournisseur muet au délai fixé', async () => {
    const hang = (_: number, init: RequestInit) =>
      new Promise<Response>((_, reject) => {
        init.signal?.addEventListener('abort', () => reject(init.signal?.reason));
      });
    const { ask } = setup(hang, { timeoutMs: 40 });
    const start = performance.now();
    expect(await ask()).toMatchObject({ status: 504, body: { reason: 'timeout' } });
    expect(performance.now() - start).toBeLessThan(1000);
  });

  it('le délai de production est de 5 secondes', () => {
    expect(readConfig({}).timeoutMs).toBe(5000);
  });

  it('journalise le code HTTP exact et ouvre le circuit après 3 échecs', async () => {
    const { ask, calls, health, clock } = setup((n) =>
      n <= 3 ? new Response('quota', { status: 429 }) : geminiReply(JSON.stringify(SPEC)),
    );
    for (let i = 0; i < 3; i++) {
      expect(await ask()).toMatchObject({ status: 502, body: { reason: 'http_error', upstreamStatus: 429 } });
    }
    expect((await health()).telemetry[0]).toMatchObject({ outcome: 'http_error', status: 429 });
    expect((await health()).state).toBe('circuit_open');
    expect(await ask()).toMatchObject({ status: 503, body: { reason: 'circuit_open' } });
    expect(calls).toHaveLength(3);

    clock.now += 61_000;
    expect((await ask()).body.ok).toBe(true);
    expect((await health()).state).toBe('operational');
  });

  it('bascule sur le fournisseur compatible si Gemini échoue', async () => {
    const config = readConfig({
      GEMINI_API_KEY: KEY,
      OPENAI_COMPAT_API_KEY: 'k2',
      OPENAI_COMPAT_BASE_URL: 'https://exemple.test/v1/',
      OPENAI_COMPAT_MODEL: 'qwen',
    });
    const { ask, calls } = setup(
      (n) =>
        n === 1
          ? new Response('', { status: 500 })
          : Response.json({ choices: [{ message: { content: JSON.stringify(SPEC) } }] }),
      { providers: config.providers },
    );
    expect((await ask()).body).toMatchObject({ ok: true, provider: 'compatible', model: 'qwen' });
    expect(calls[1]?.url).toBe('https://exemple.test/v1/chat/completions');
  });

  it('ne divulgue la clé dans aucune réponse', async () => {
    const { app, ask, health } = setup(() => new Response(KEY, { status: 401 }));
    const outputs = [await ask(), await health(), await (await request(app, '/api/version')).json()];
    expect(JSON.stringify(outputs)).not.toContain(KEY);
  });
});

describe('diagnostic IA optionnel', () => {
  it('répond explicitement quand le fournisseur n’est pas configuré', async () => {
    const app = createApp(readConfig({}));
    const response = await request(app, '/api/diagnostic', {
      method: 'POST',
      body: JSON.stringify({ prompt: 'Relis ce diagnostic', context: 'local' }),
    });
    expect(response.status).toBe(503);
    expect(ProjectDiagnosticResponse.parse(await response.json())).toMatchObject({
      ok: false,
      reason: 'not_configured',
    });
  });

  it('valide la réponse et transmet le contexte comme donnée', async () => {
    const { askDiagnostic, calls } = setup(() =>
      geminiReply(JSON.stringify({ message: 'Vérifier le circuit.', suggestions: ['Contrôler R.'] })),
    );
    expect(await askDiagnostic()).toMatchObject({
      status: 200,
      body: { ok: true, attempts: 1, message: 'Vérifier le circuit.' },
    });
    const sent = JSON.parse(String(calls[0]?.init.body));
    expect(sent.input).toContain('circuit: avertissement déterministe');
    expect(sent.response_format.schema.properties.message).toBeDefined();
  });

  it('corrige une sortie invalide sans contourner le contrat', async () => {
    const { askDiagnostic, calls } = setup(() => geminiReply('pas du JSON'));
    expect(await askDiagnostic()).toMatchObject({
      status: 502,
      body: { ok: false, reason: 'invalid_output', attempts: 3 },
    });
    expect(calls).toHaveLength(3);
  });
});

describe('suggestions SysML/UML', () => {
  const suggestion = {
    nodes: [{ id: 'req-ai', kind: 'requirement', name: 'Exigence industrielle' }],
    edges: [],
  };

  it('retourne une suggestion sémantique strictement typée', async () => {
    const { askModeling, calls } = setup(() => geminiReply(JSON.stringify(suggestion)));
    const result = await askModeling();
    expect(result).toMatchObject({ status: 200, body: { ok: true, attempts: 1 } });
    expect(result.body.suggestion).toEqual(suggestion);
    expect(result.body.suggestion?.nodes[0]).not.toHaveProperty('position');
    const sent = JSON.parse(String(calls[0]?.init.body));
    expect(sent.response_format.schema.additionalProperties).toBe(false);
  });

  it('corrige au maximum trois sorties invalides', async () => {
    const { askModeling, calls } = setup(() => geminiReply('{"nodes":[],"edges":[],"position":{"x":1}}'));
    expect(await askModeling()).toMatchObject({
      status: 502,
      body: { ok: false, reason: 'invalid_output', attempts: 3 },
    });
    expect(calls).toHaveLength(3);
  });

  it('interrompt la suggestion au délai serveur', async () => {
    const hang = (_: number, init: RequestInit) =>
      new Promise<Response>((_, reject) => {
        init.signal?.addEventListener('abort', () => reject(init.signal?.reason));
      });
    const { askModeling } = setup(hang, { timeoutMs: 40 });
    expect(await askModeling()).toMatchObject({ status: 504, body: { ok: false, reason: 'timeout' } });
  });
});

describe('configuration des clés', () => {
  it('lit Gemini_Key comme alias de GEMINI_API_KEY', () => {
    const withAlias = readConfig({ Gemini_Key: KEY });
    expect(withAlias.providers).toHaveLength(1);
    expect(withAlias.providers[0]).toMatchObject({ id: 'gemini', apiKey: KEY });
  });
  it('privilégie GEMINI_API_KEY quand les deux sont présents', () => {
    const both = readConfig({ GEMINI_API_KEY: 'valeur-convention', Gemini_Key: 'valeur-alias' });
    expect(both.providers[0]?.apiKey).toBe('valeur-convention');
  });
  it('aucun fournisseur quand aucune clé n’est fournie', () => {
    expect(readConfig({}).providers).toHaveLength(0);
  });
});

describe('garde-fous', () => {
  it('limite le débit par adresse', async () => {
    const { ask } = setup(() => geminiReply(JSON.stringify(SPEC)), { perMinute: 2 });
    await ask();
    await ask();
    expect(await ask()).toMatchObject({ status: 429, body: { reason: 'rate_limited' } });
  });
  it('coupe les appels au plafond quotidien', async () => {
    const { ask, calls } = setup(() => geminiReply(JSON.stringify(SPEC)), { dailyLimit: 1 });
    await ask();
    expect((await ask()).body).toMatchObject({ reason: 'quota_reached' });
    expect(calls).toHaveLength(1);
  });
});

describe('webhooks des agents', () => {
  const app = createApp(readConfig({}));
  const run = (id: string, body: unknown) =>
    request(app, `/api/agents/${id}/run`, { method: 'POST', body: JSON.stringify(body) });
  it('exécute le workflow côté serveur', async () => {
    const res = await run('mobilite', { input: 'joint de cardan' });
    expect(res.status).toBe(200);
    expect((await res.json()).metrics).toMatchObject({ mechanismId: 'cardan', m: 1, h: 3 });
  });
  it('répond 422, 404 ou 400 selon le cas', async () => {
    expect((await run('mobilite', { input: 'un grille-pain' })).status).toBe(422);
    expect((await run('inconnu', { input: 'x' })).status).toBe(404);
    expect((await run('mobilite', {})).status).toBe(400);
  });
});
