import { executeWorkflow, findTemplate, TEMPLATES, usesServer, webhookPath } from '@kinetix/agents-core';
import { MODULES } from '@kinetix/lab-registry';
import { ModelingAiRequest, type ModelingAiResponse } from '@kinetix/modeling-core';
import {
  type AiFailure,
  ProjectDiagnosticRequest,
  type ProjectDiagnosticResponse,
  SparkImageRequest,
  SparkRequest,
  type VersionInfo,
} from '@kinetix/spark-core';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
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

const clientKey = (req: Request): string =>
  req.header('x-forwarded-for')?.split(',')[0]?.trim() || req.ip || 'inconnu';

const send = <T>(res: Response, payload: T, status = 200): Response => res.status(status).json(payload);

/** API Express partagée par le serveur local et la route Next.js de Vercel. */
export function createApp(config: ApiConfig, deps: Partial<RouterDeps> = {}): Express {
  const now = deps.now ?? Date.now;
  const router = new AiRouter(config, {
    fetch: deps.fetch ?? fetch,
    now,
    log: deps.log ?? ((entry) => console.log(JSON.stringify({ TELEMETRY: entry }))),
  });
  const limiter = new RateLimiter(config.perMinute, 60_000, now);
  const app = express();
  app.disable('x-powered-by');

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  // Les images ont une limite propre ; tous les autres corps JSON restent limités à 16 Ko.
  app.use('/api/ai/spark/image', express.json({ limit: '2mb', type: () => true }));
  app.use('/api', express.json({ limit: '16kb', type: () => true }));

  app.get('/api/version', (_req, res) =>
    send(res, { ...BUILD_INFO, environment: config.environment } satisfies VersionInfo),
  );
  app.get('/api/health', (_req, res) => send(res, { status: 'ok', time: new Date(now()).toISOString() }));
  app.get('/api/modules', (_req, res) => send(res, { modules: MODULES }));
  app.get('/api/ai/health', (_req, res) => send(res, router.health()));

  app.post('/api/diagnostic', async (req, res) => {
    const body = ProjectDiagnosticRequest.safeParse(req.body);
    if (!body.success) return send(res, { error: 'invalid_request' }, 400);
    if (!limiter.allow(clientKey(req))) return send(res, { error: 'rate_limited' }, 429);
    const response: ProjectDiagnosticResponse = await router.generateDiagnostic(body.data);
    return send(res, response, response.ok ? 200 : HTTP_STATUS[response.reason]);
  });

  app.post('/api/ai/spark', async (req, res) => {
    const body = SparkRequest.safeParse(req.body);
    if (!body.success) return send(res, failure('invalid_request'), 400);
    if (!limiter.allow(clientKey(req))) return send(res, failure('rate_limited'), 429);
    const response = await router.generate(body.data.prompt);
    return send(res, response, response.ok ? 200 : HTTP_STATUS[response.reason]);
  });

  app.post('/api/ai/spark/image', async (req, res) => {
    const body = SparkImageRequest.safeParse(req.body);
    if (!body.success) return send(res, failure('invalid_request'), 400);
    if (!limiter.allow(clientKey(req))) return send(res, failure('rate_limited'), 429);
    const response = await router.generate(body.data.prompt, body.data.image);
    return send(res, response, response.ok ? 200 : HTTP_STATUS[response.reason]);
  });

  app.post('/api/ai/modeling', async (req, res) => {
    const body = ModelingAiRequest.safeParse(req.body);
    if (!body.success) return send(res, modelingFailure('invalid_request'), 400);
    if (!limiter.allow(clientKey(req))) return send(res, modelingFailure('rate_limited'), 429);
    const response: ModelingAiResponse = await router.generateModeling(body.data);
    return send(res, response, response.ok ? 200 : HTTP_STATUS[response.reason]);
  });

  app.get('/api/agents', (_req, res) =>
    send(
      res,
      TEMPLATES.map((t) => ({
        id: t.id,
        name: t.name,
        description: t.description,
        webhook: webhookPath(t.id),
        needsServerModel: usesServer(t),
      })),
    ),
  );

  app.post('/api/agents/:id/run', async (req, res) => {
    const workflow = findTemplate(req.params.id);
    if (!workflow) {
      return send(res, { error: 'unknown_agent', known: TEMPLATES.map((t) => t.id) }, 404);
    }
    const body = RunRequest.safeParse(req.body);
    if (!body.success) {
      return send(res, { error: 'invalid_request', expected: { input: 'texte' } }, 400);
    }
    if (!limiter.allow(clientKey(req))) return send(res, { error: 'rate_limited' }, 429);
    const run = await executeWorkflow(workflow, body.data.input, {
      askServer: (prompt) => router.generate(prompt),
    });
    return send(res, run, run.status === 'success' ? 200 : 422);
  });

  app.use('/api', (req, res) => send(res, { error: 'not_found', path: req.originalUrl.split('?')[0] }, 404));

  app.use((error: unknown, req: Request, res: Response, _next: NextFunction) => {
    const bodyError = typeof error === 'object' && error !== null && 'type' in error ? error.type : undefined;
    if (bodyError === 'entity.too.large') return send(res, { error: 'body_too_large' }, 413);
    if (bodyError === 'entity.parse.failed') {
      if (req.path === '/api/ai/spark' || req.path === '/api/ai/spark/image') {
        return send(res, failure('invalid_request'), 400);
      }
      if (req.path === '/api/ai/modeling') return send(res, modelingFailure('invalid_request'), 400);
      if (/^\/api\/agents\/[^/]+\/run$/.test(req.path)) {
        return send(res, { error: 'invalid_request', expected: { input: 'texte' } }, 400);
      }
      return send(res, { error: 'invalid_request' }, 400);
    }
    console.error(
      JSON.stringify({
        level: 'error',
        path: req.originalUrl,
        message: error instanceof Error ? error.message : String(error),
      }),
    );
    return send(res, { error: 'internal_error' }, 500);
  });
  return app;
}
