import { type ModuleCatalog, ModuleCatalogSchema } from '@kinetix/lab-registry/contracts';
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

let healthSnapshot: { value: AiHealth; at: number } | null = null;
let healthRequest: Promise<AiHealth> | null = null;
let healthGeneration = 0;

/** Invalide le cache et ignore les réponses d’une lecture commencée avant l’appel IA. */
export const invalidateHealth = (): void => {
  healthGeneration += 1;
  healthSnapshot = null;
  healthRequest = null;
};

/** Une seule lecture en vol, partagée par le header, /status et les pré-vérifications IA. */
export const fetchHealth = (): Promise<AiHealth> => {
  if (healthRequest) return healthRequest;
  const generation = healthGeneration;
  const request = getJson('/api/ai/health', AiHealth)
    .then((value) => {
      if (generation === healthGeneration) healthSnapshot = { value, at: Date.now() };
      return value;
    })
    .finally(() => {
      if (healthRequest === request) healthRequest = null;
    });
  healthRequest = request;
  return request;
};

export const fetchVersion = (): Promise<VersionInfo> => getJson('/api/version', VersionInfo);

export const fetchModules = (): Promise<ModuleCatalog> => getJson('/api/modules', ModuleCatalogSchema);

const UNAVAILABLE: Partial<Record<AiHealth['state'], string>> = {
  not_configured: "l'IA serveur n'est pas configurée (aucune clé côté serveur).",
  circuit_open: 'appels suspendus après plusieurs échecs consécutifs.',
};

/** Le cache court évite un preflight à chaque interaction sans garder un état obsolète. */
const healthForRequest = async (): Promise<AiHealth> => {
  if (healthSnapshot && Date.now() - healthSnapshot.at < 1000) return healthSnapshot.value;
  return fetchHealth();
};

/**
 * Ne lève jamais : tout échec devient un résultat affichable, avec son code HTTP s'il existe.
 * Les états déjà connus qui empêchent l'appel sont résolus sans requête 503 inutile.
 */
export async function askSpark(prompt: string, image?: SparkImage): Promise<SparkResponse> {
  const state = await healthForRequest().then(
    (health) => health.state,
    () => null,
  );
  const unavailable = state && UNAVAILABLE[state];
  if (unavailable && (state === 'not_configured' || state === 'circuit_open')) {
    invalidateHealth();
    return { ok: false, reason: state, upstreamStatus: null, message: unavailable };
  }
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
  } finally {
    // Le prochain préflight doit lire l'état réellement mis à jour par le serveur.
    invalidateHealth();
  }
}
