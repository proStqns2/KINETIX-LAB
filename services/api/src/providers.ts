import type { SparkImage } from '@kinetix/spark-core';
import type { ProviderConfig } from './config';

export type Fetch = typeof fetch;

export interface TextContent {
  type: 'text';
  text: string;
}

export interface ImageContent {
  type: 'image';
  data: string;
  mime_type: SparkImage['mimeType'];
}

export type ProviderInput = string | (TextContent | ImageContent)[];

export interface ProviderRequest {
  system: string;
  input: ProviderInput;
  schema: unknown;
  signal: AbortSignal;
}

export class UpstreamError extends Error {
  constructor(readonly status: number) {
    super(`HTTP ${status}`);
  }
}

/** Gemini Interactions API : la réponse est une liste de `steps` (schéma en vigueur depuis juin 2026). */
async function callGemini(config: ProviderConfig, request: ProviderRequest, fetcher: Fetch): Promise<string> {
  const response = await fetcher(`${config.baseUrl}/interactions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': config.apiKey },
    signal: request.signal,
    body: JSON.stringify({
      model: config.model,
      system_instruction: request.system,
      input: request.input,
      store: false,
      // `high` est le défaut du modèle et ne tient pas dans un délai de 5 s.
      generation_config: { thinking_level: 'low', max_output_tokens: 4096 },
      response_format: { type: 'text', mime_type: 'application/json', schema: request.schema },
    }),
  });
  if (!response.ok) throw new UpstreamError(response.status);
  const body = (await response.json()) as {
    steps?: { type?: string; content?: { type?: string; text?: string }[] }[];
  };
  return (body.steps ?? [])
    .filter((s) => s.type === 'model_output')
    .flatMap((s) => s.content ?? [])
    .filter((c) => c.type === 'text')
    .map((c) => c.text ?? '')
    .join('');
}

type ChatContent = { type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } };

async function callCompatible(
  config: ProviderConfig,
  request: ProviderRequest,
  fetcher: Fetch,
): Promise<string> {
  const content: ChatContent[] =
    typeof request.input === 'string'
      ? [{ type: 'text', text: request.input }]
      : request.input.map((block) =>
          block.type === 'text'
            ? { type: 'text', text: block.text }
            : {
                type: 'image_url',
                image_url: { url: `data:${block.mime_type};base64,${block.data}` },
              },
        );
  const response = await fetcher(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.apiKey}` },
    signal: request.signal,
    body: JSON.stringify({
      model: config.model,
      messages: [
        { role: 'system', content: `${request.system}\nSchéma JSON : ${JSON.stringify(request.schema)}` },
        { role: 'user', content },
      ],
      response_format: { type: 'json_object' },
    }),
  });
  if (!response.ok) throw new UpstreamError(response.status);
  const body = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  return body.choices?.[0]?.message?.content ?? '';
}

export const callProvider = (
  config: ProviderConfig,
  request: ProviderRequest,
  fetcher: Fetch,
): Promise<string> =>
  config.kind === 'gemini' ? callGemini(config, request, fetcher) : callCompatible(config, request, fetcher);
