import { type ProjectDiagnosticRequest, ProjectDiagnosticResponse } from '@kinetix/spark-core';

const TIMEOUT_MS = 6000;

/** Appel optionnel côté serveur ; le diagnostic déterministe reste disponible sans cette route. */
export async function askDiagnostic(input: ProjectDiagnosticRequest): Promise<ProjectDiagnosticResponse> {
  const started = Date.now();
  try {
    const response = await fetch('/api/diagnostic', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const parsed = ProjectDiagnosticResponse.safeParse(await response.json().catch(() => null));
    if (parsed.success) return parsed.data;
    return {
      ok: false,
      reason: 'invalid_output',
      message: `Réponse illisible du serveur (HTTP ${response.status}).`,
      upstreamStatus: response.status,
      attempts: 0,
      latencyMs: Date.now() - started,
    };
  } catch (cause) {
    const timedOut = cause instanceof Error && cause.name === 'TimeoutError';
    return {
      ok: false,
      reason: timedOut ? 'timeout' : 'network_error',
      message: timedOut ? 'Aucune réponse IA dans le délai imparti.' : 'Serveur IA injoignable.',
      upstreamStatus: null,
      attempts: 0,
      latencyMs: Date.now() - started,
    };
  }
}
