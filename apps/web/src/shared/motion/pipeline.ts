/**
 * Chronométrage des calculs d'atelier.
 *
 * Un atelier ne doit pas seulement afficher « calcul en cours » : il doit dire
 * combien de temps chaque étape réelle a pris. Ce module ne dépend ni de React
 * ni du DOM, ce qui permet de le tester avec une horloge factice.
 */

export type PhaseStatus = 'pending' | 'running' | 'done' | 'failed';

export interface PhasePlan {
  id: string;
  label: string;
}

export interface PhaseRecord extends PhasePlan {
  ms: number;
  status: PhaseStatus;
}

export type Clock = () => number;

export interface PipelineResult<T> {
  value: T | null;
  error: unknown;
  phases: PhaseRecord[];
  totalMs: number;
}

const defaultClock: Clock = () => (typeof performance === 'undefined' ? Date.now() : performance.now());

/** Plan d'atelier prêt à courir : toutes les étapes sont en attente. */
export function pendingPhases(plan: readonly PhasePlan[]): PhaseRecord[] {
  return plan.map((phase) => ({ ...phase, ms: 0, status: 'pending' as const }));
}

function settle(
  plan: readonly PhasePlan[],
  stamps: readonly { id: string; ms: number }[],
  failedAt: string | null,
): PhaseRecord[] {
  return plan.map((phase) => {
    const stamp = stamps.find((item) => item.id === phase.id);
    if (stamp) return { ...phase, ms: Math.max(0, Math.round(stamp.ms)), status: 'done' as const };
    if (phase.id === failedAt) return { ...phase, ms: 0, status: 'failed' as const };
    return { ...phase, ms: 0, status: 'pending' as const };
  });
}

/**
 * Exécute une tâche en mesurant les étapes qu'elle signale via `mark(id)`.
 * Une erreur n'annule pas les mesures déjà prises : l'atelier peut montrer
 * l'étape fautive et le temps perdu avant l'échec.
 */
export async function runPhases<T>(
  plan: readonly PhasePlan[],
  task: (mark: (id: string) => void) => Promise<T>,
  clock: Clock = defaultClock,
): Promise<PipelineResult<T>> {
  const started = clock();
  let cursor = started;
  const stamps: { id: string; ms: number }[] = [];
  const known = new Set(plan.map((phase) => phase.id));
  const mark = (id: string) => {
    if (!known.has(id)) return;
    const current = clock();
    stamps.push({ id, ms: current - cursor });
    cursor = current;
  };

  try {
    const value = await task(mark);
    const totalMs = Math.max(0, Math.round(clock() - started));
    return { value, error: null, phases: settle(plan, stamps, null), totalMs };
  } catch (error) {
    const marked = new Set(stamps.map((stamp) => stamp.id));
    const failedAt = plan.find((phase) => !marked.has(phase.id))?.id ?? null;
    const totalMs = Math.max(0, Math.round(clock() - started));
    return { value: null, error, phases: settle(plan, stamps, failedAt), totalMs };
  }
}

export interface StatDelta {
  /** Écart algébrique entre l'exécution précédente et la nouvelle. */
  value: number;
  tone: 'up' | 'down' | 'flat';
  label: string;
}

/**
 * Écart entre deux exécutions. Les valeurs négatives utilisent le vrai signe
 * moins (U+2212) pour rester lisibles en police mono.
 */
export function statDelta(previous: number | null, next: number): StatDelta | null {
  if (previous === null || !Number.isFinite(previous) || !Number.isFinite(next)) return null;
  const value = Math.round(next - previous);
  if (value === 0) return { value, tone: 'flat', label: '=' };
  return {
    value,
    tone: value > 0 ? 'up' : 'down',
    label: `${value > 0 ? '+' : '\u2212'}${Math.abs(value)}`,
  };
}

/** Durée lisible : 0,4 ms, 42 ms, 1,20 s. */
export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '—';
  if (ms < 1) return `${ms.toFixed(1).replace('.', ',')} ms`;
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(2).replace('.', ',')} s`;
}

/**
 * Analyse statique du source, avant toute exécution : nombre de lignes utiles,
 * de primitives et d'opérations booléennes. C'est un vrai parcours du texte,
 * pas une estimation.
 */
export interface SourceSurvey {
  lines: number;
  primitives: number;
  booleans: number;
  comments: number;
}

const PRIMITIVE_PATTERN =
  /\b(cube|sphere|cylinder|polyhedron|square|circle|polygon|box|bracket|plate|shaft|gear|mesh)\b/gi;
const BOOLEAN_PATTERN = /\b(union|difference|intersection|hull|minkowski)\b/gi;

export function surveySource(source: string): SourceSurvey {
  const lines = source.split(/\r?\n/);
  let comments = 0;
  let useful = 0;
  let primitives = 0;
  let booleans = 0;
  let inBlock = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (inBlock) {
      comments += 1;
      if (line.includes('*/')) inBlock = false;
      continue;
    }
    if (line.startsWith('/*')) {
      comments += 1;
      inBlock = !line.includes('*/');
      continue;
    }
    if (line.startsWith('//')) {
      comments += 1;
      continue;
    }
    useful += 1;
    primitives += line.match(PRIMITIVE_PATTERN)?.length ?? 0;
    booleans += line.match(BOOLEAN_PATTERN)?.length ?? 0;
  }
  return { lines: useful, primitives, booleans, comments };
}

export function formatSurvey(survey: SourceSurvey): string {
  const parts = [`${survey.lines} ligne${survey.lines > 1 ? 's' : ''}`];
  if (survey.primitives > 0) parts.push(`${survey.primitives} primitive${survey.primitives > 1 ? 's' : ''}`);
  if (survey.booleans > 0) parts.push(`${survey.booleans} booléen${survey.booleans > 1 ? 's' : ''}`);
  if (survey.comments > 0) parts.push(`${survey.comments} commentaire${survey.comments > 1 ? 's' : ''}`);
  return parts.join(' · ');
}
