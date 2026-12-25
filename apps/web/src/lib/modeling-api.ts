import {
  type ModelingAiRequest,
  ModelingAiResponse,
  type ModelingAiResponse as ModelingAiResponseData,
} from '@kinetix/modeling-core';
import { invalidateHealth } from './api';

const TIMEOUT_MS = 5000;

const failure = (
  reason: Extract<ModelingAiResponseData['reason'], 'timeout' | 'network_error' | 'invalid_output'>,
  message: string,
  started: number,
): ModelingAiResponseData => ({
  ok: false,
  reason,
  message,
  attempts: 0,
  latencyMs: Math.max(0, Math.round(Date.now() - started)),
});

/** Appel strictement serveur ; aucune clé n'entre dans ce module ou dans une URL. */
export async function askModeling(input: ModelingAiRequest): Promise<ModelingAiResponseData> {
  const started = Date.now();
  try {
    const response = await fetch('/api/ai/modeling', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const parsed = ModelingAiResponse.safeParse(await response.json().catch(() => null));
    if (parsed.success) return parsed.data;
    console.error('Réponse IA du laboratoire invalide.', { status: response.status });
    return failure('invalid_output', `Réponse illisible du serveur (HTTP ${response.status}).`, started);
  } catch (error) {
    const timedOut = error instanceof Error && error.name === 'TimeoutError';
    const message = timedOut
      ? 'Aucune réponse IA dans les 5 secondes ; repli local sans modification.'
      : 'Serveur IA injoignable ; repli local sans modification.';
    if (!timedOut) console.error('Appel IA du laboratoire impossible.', error);
    return failure(timedOut ? 'timeout' : 'network_error', message, started);
  } finally {
    // La santé du fournisseur doit être relue après chaque essai Modeling.
    invalidateHealth();
  }
}
