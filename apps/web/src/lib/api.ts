import { AiHealth, type SparkImage, SparkResponse, VersionInfo } from '@kinetix/spark-core';
import type * as z from 'zod/mini';

/** Le serveur coupe à 5 s et répond un 504 ; une seconde de marge pour recevoir cette réponse. */
const AI_CLIENT_TIMEOUT = 6000;

async function getJson<T>(path: string, schema: z.ZodMiniType<T>): Promise<T> {
  const response = await fetch(path, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error(`${path} a répondu HTTP ${response.status}.`);
  const parsed = schema.safeParse(await response.json());
  if (!parsed.success) throw new Error(`${path} a renvoyé une réponse inattendue.`);
  return parsed.data;
}

export const fetchHealth = (): Promise<AiHealth> => getJson('/api/ai/health', AiHealth);
export const fetchVersion = (): Promise<VersionInfo> => getJson('/api/version', VersionInfo);

/** États où le serveur refuserait l'appel : inutile de l'envoyer. */
const UNAVAILABLE: Partial<Record<AiHealth['state'], string>> = {
  not_configured: "l'IA serveur n'est pas configurée (aucune clé côté serveur).",
  circuit_open: 'appels suspendus après plusieurs échecs consécutifs.',
};

/** Ne lève jamais : tout échec devient un résultat affichable, avec son code HTTP s'il existe. */
export async function askSpark(prompt: string, image?: SparkImage): Promise<SparkResponse> {
  // Sans réponse de l'état, on tente l'appel : c'est lui qui dira ce qui ne va pas.
  const state = await fetchHealth().then(
    (health) => health.state,
    () => null,
  );
  const unavailable = state && UNAVAILABLE[state];
  if (unavailable && (state === 'not_configured' || state === 'circuit_open'))
    return { ok: false, reason: state, upstreamStatus: null, message: unavailable };
  try {
    const response = await fetch(image ? '/api/ai/spark/image' : '/api/ai/spark', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(image ? { prompt, image } : { prompt }),
      signal: AbortSignal.timeout(AI_CLIENT_TIMEOUT),
    });
    const parsed = SparkResponse.safeParse(await response.json().catch(() => null));
    if (parsed.success) return parsed.data;
    return {
      ok: false,
      reason: 'http_error',
      upstreamStatus: response.status,
      message: `réponse illisible du serveur (HTTP ${response.status}).`,
    };
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === 'TimeoutError';
    return {
      ok: false,
      reason: timedOut ? 'timeout' : 'network_error',
      upstreamStatus: null,
      message: timedOut
        ? 'aucune réponse dans le délai imparti.'
        : 'serveur injoignable depuis votre navigateur.',
    };
  }
}
