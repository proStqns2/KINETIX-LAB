import { executeWorkflow, findTemplate, TEMPLATES, usesServer, webhookPath } from '@kinetix/agents-core';
import { MODULES } from '@kinetix/lab-registry';
import { ModelingAiRequest, type ModelingAiResponse } from '@kinetix/modeling-core';
import {
  type AiFailure,
  ProjectDiagnosticRequest,
  type ProjectDiagnosticResponse,
  SparkImageRequest,
  SparkRequest,
  type SparkResponse,
  type VersionInfo,
} from '@kinetix/spark-core';
import { type Context, Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { z } from 'zod';
import { AiRouter, failure, modelingFailure, type RouterDeps } from './ai-router';
import { BUILD_INFO } from './build-info';
import type { ApiConfig } from './config';
import { RateLimiter } from './limits';

const HTTP_STATUS: Record<AiFailure, 400 | 429 | 502 | 503 | 504> = {
  invalid_request: 400,
  rate_limited: 429,
  quota_reached: 429,
  invalid_output: 502,
  http_error: 502,
  network_error: 502,
  not_configured: 503,
  circuit_open: 503,
  timeout: 504,
};

// Les messages de validation sont renvoyés au modèle pour qu'il se corrige : ils doivent être explicites.
z.config(z.locales.fr());

const RunRequest = z.object({ input: z.string().trim().max(1500) });

const clientKey = (c: Context): string => c.req.header('x-forwarded-for')?.split(',')[0]?.trim() || 'inconnu';

const readJson = async (c: Context): Promise<unknown> => c.req.json().catch(() => null);

export function createApp(config: ApiConfig, deps: Partial<RouterDeps> = {}): Hono {
  const now = deps.now ?? Date.now;
  const router = new AiRouter(config, {
    fetch: deps.fetch ?? fetch,
    now,
    log: deps.log ?? ((entry) => console.log(JSON.stringify({ TELEMETRY: entry }))),
  });
  const limiter = new RateLimiter(config.perMinute, 60_000, now);
  const app = new Hono().basePath('/api');

  app.use('*', async (c, next) => {
    await next();
    c.header('Cache-Control', 'no-store');
  });
  const jsonBodyLimit = bodyLimit({
    maxSize: 16 * 1024,
    onError: (c) => c.json({ error: 'body_too_large' }, 413),
  });
  const imageBodyLimit = bodyLimit({
    maxSize: 2 * 1024 * 1024,
    onError: (c) => c.json({ error: 'body_too_large' }, 413),
  });
  app.use('*', async (c, next) => {
    // Les images sont validées séparément : un JSON texte reste limité à 16 Ko.
    if (c.req.path === '/api/ai/spark/image') return next();
    return jsonBodyLimit(c, next);
  });

  app.get('/version', (c) => c.json<VersionInfo>({ ...BUILD_INFO, environment: config.environment }));
  app.get('/health', (c) => c.json({ status: 'ok', time: new Date(now()).toISOString() }));
  app.get('/modules', (c) => c.json({ modules: MODULES }));
  app.get('/ai/health', (c) => c.json(router.health()));

  app.post('/diagnostic', async (c) => {
    const body = ProjectDiagnosticRequest.safeParse(await readJson(c));
    if (!body.success) return c.json({ error: 'invalid_request' }, 400);
    if (!limiter.allow(clientKey(c))) return c.json({ error: 'rate_limited' }, 429);
    const response: ProjectDiagnosticResponse = await router.generateDiagnostic(body.data);
    return c.json(response, response.ok ? 200 : HTTP_STATUS[response.reason]);
  });

  app.post('/ai/spark', async (c) => {
    const send = (r: SparkResponse) => c.json(r, r.ok ? 200 : HTTP_STATUS[r.reason]);
    const body = SparkRequest.safeParse(await readJson(c));
    if (!body.success) return send(failure('invalid_request'));
    if (!limiter.allow(clientKey(c))) return send(failure('rate_limited'));
    return send(await router.generate(body.data.prompt));
  });

  app.post('/ai/spark/image', imageBodyLimit, async (c) => {
    const send = (r: SparkResponse) => c.json(r, r.ok ? 200 : HTTP_STATUS[r.reason]);
    const body = SparkImageRequest.safeParse(await readJson(c));
    if (!body.success) return send(failure('invalid_request'));
    if (!limiter.allow(clientKey(c))) return send(failure('rate_limited'));
    return send(await router.generate(body.data.prompt, body.data.image));
  });

  app.post('/ai/modeling', async (c) => {
    const send = (response: ModelingAiResponse) =>
      c.json(response, response.ok ? 200 : HTTP_STATUS[response.reason]);
    const body = ModelingAiRequest.safeParse(await readJson(c));
    if (!body.success) return send(modelingFailure('invalid_request'));
    if (!limiter.allow(clientKey(c))) return send(modelingFailure('rate_limited'));
    return send(await router.generateModeling(body.data));
  });

  app.get('/agents', (c) =>
    c.json(
      TEMPLATES.map((t) => ({
        id: t.id,
        name: t.name,
        description: t.description,
        webhook: webhookPath(t.id),
        needsServerModel: usesServer(t),
      })),
    ),
  );

  app.post('/agents/:id/run', async (c) => {
    const workflow = findTemplate(c.req.param('id'));
    if (!workflow) return c.json({ error: 'unknown_agent', known: TEMPLATES.map((t) => t.id) }, 404);
    const body = RunRequest.safeParse(await readJson(c));
    if (!body.success) return c.json({ error: 'invalid_request', expected: { input: 'texte' } }, 400);
    if (!limiter.allow(clientKey(c))) return c.json({ error: 'rate_limited' }, 429);
    const run = await executeWorkflow(workflow, body.data.input, {
      askServer: (prompt) => router.generate(prompt),
    });
    return c.json(run, run.status === 'success' ? 200 : 422);
  });

  app.notFound((c) => c.json({ error: 'not_found', path: c.req.path }, 404));
  app.onError((error, c) => {
    console.error(JSON.stringify({ level: 'error', path: c.req.path, message: error.message }));
    return c.json({ error: 'internal_error' }, 500);
  });
  return app;
}
