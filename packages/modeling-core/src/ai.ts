import { z } from 'zod';
import { EDGE_KINDS, NODE_KINDS } from './schema';

const id = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);

/** Contrat d’entrée : aucune clé, aucune coordonnée et aucun résultat de validation. */
export const ModelingAiRequest = z
  .object({
    prompt: z.string().trim().min(1).max(1500),
    mode: z.enum(['sysml', 'uml', 'hybride']),
    mechanismId: z.string().trim().min(1).max(80),
  })
  .strict();

/** Seule la sémantique est demandée au modèle ; ELK et le validateur restent locaux. */
export const ModelingAiSuggestion = z
  .object({
    nodes: z
      .array(
        z
          .object({
            id,
            kind: z.enum(NODE_KINDS),
            name: z.string().trim().min(1).max(80),
            text: z.string().max(4000).optional(),
            stereotype: z.string().max(60).optional(),
          })
          .strict(),
      )
      .max(30),
    edges: z
      .array(
        z
          .object({
            source: id,
            target: id,
            kind: z.enum(EDGE_KINDS),
            label: z.string().max(160).optional(),
            event: z.string().max(500).optional(),
            guard: z.string().max(500).optional(),
          })
          .strict(),
      )
      .max(60),
  })
  .strict();

const modelingAiMetadata = {
  provider: z.string().max(80).optional(),
  model: z.string().max(120).optional(),
  attempts: z.number().int().min(0).max(3),
  latencyMs: z.number().int().nonnegative(),
} as const;

export const ModelingAiResponse = z.discriminatedUnion('ok', [
  z
    .object({
      ok: z.literal(true),
      suggestion: ModelingAiSuggestion,
      reason: z.literal('success'),
      message: z.string().max(1000),
      ...modelingAiMetadata,
    })
    .strict(),
  z
    .object({
      ok: z.literal(false),
      suggestion: z.never().optional(),
      reason: z.enum([
        'not_configured',
        'timeout',
        'circuit_open',
        'http_error',
        'network_error',
        'invalid_output',
        'rate_limited',
        'quota_reached',
        'invalid_request',
      ]),
      message: z.string().max(1000),
      ...modelingAiMetadata,
    })
    .strict(),
]);

export type ModelingAiRequest = z.infer<typeof ModelingAiRequest>;
export type ModelingAiSuggestion = z.infer<typeof ModelingAiSuggestion>;
export type ModelingAiResponse = z.infer<typeof ModelingAiResponse>;
export type ModelingAiFailureReason = Exclude<ModelingAiResponse['reason'], 'success'>;

/** Schéma JSON transmis au provider, avec additionalProperties:false à chaque niveau. */
export function modelingAiJsonSchema(): Record<string, unknown> {
  return {
    type: 'object',
    additionalProperties: false,
    required: ['nodes', 'edges'],
    properties: {
      nodes: {
        type: 'array',
        maxItems: 30,
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['id', 'kind', 'name'],
          properties: {
            id: { type: 'string', pattern: '^[A-Za-z0-9_-]{1,64}$' },
            kind: { type: 'string', enum: NODE_KINDS },
            name: { type: 'string', minLength: 1, maxLength: 80 },
            text: { type: 'string', maxLength: 4000 },
            stereotype: { type: 'string', maxLength: 60 },
          },
        },
      },
      edges: {
        type: 'array',
        maxItems: 60,
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['source', 'target', 'kind'],
          properties: {
            source: { type: 'string', pattern: '^[A-Za-z0-9_-]{1,64}$' },
            target: { type: 'string', pattern: '^[A-Za-z0-9_-]{1,64}$' },
            kind: { type: 'string', enum: EDGE_KINDS },
            label: { type: 'string', maxLength: 160 },
            event: { type: 'string', maxLength: 500 },
            guard: { type: 'string', maxLength: 500 },
          },
        },
      },
    },
  };
}
