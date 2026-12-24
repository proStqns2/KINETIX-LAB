import type { AiHealth } from '@kinetix/spark-core';
import type { Tone } from '@kinetix/ui';
import { useEffect, useState } from 'react';
import { useLab } from './lab';

export type HealthState =
  { kind: 'loading' } | { kind: 'error'; message: string } | { kind: 'ready'; health: AiHealth };

const LABELS: Record<AiHealth['state'], [string, Tone]> = {
  not_configured: ['IA non configurée', 'neutral'],
  unverified: ['IA non vérifiée', 'warn'],
  operational: ['IA opérationnelle', 'ok'],
  degraded: ['IA en échec', 'danger'],
  circuit_open: ['IA suspendue', 'danger'],
};

export const describeHealth = (s: HealthState): [string, Tone] => {
  if (s.kind === 'loading') return ['IA : lecture…', 'neutral'];
  if (s.kind === 'error') return ['API injoignable', 'danger'];
  return LABELS[s.health.state];
};

/** Lit `/api/ai/health`, seule source de l'état de l'IA, et la relit après chaque appel. */
export function useHealth(refresh = 0): HealthState {
  const [state, setState] = useState<HealthState>({ kind: 'loading' });
  const answered = useLab((s) => (s.outcome?.kind === 'ai' ? s.outcome : null));
  // biome-ignore lint/correctness/useExhaustiveDependencies: `answered` et `refresh` déclenchent la relecture
  useEffect(() => {
    let live = true;
    void import('@/lib/api')
      .then(({ fetchHealth }) => fetchHealth())
      .then((health) => live && setState({ kind: 'ready', health }))
      .catch((e: Error) => live && setState({ kind: 'error', message: e.message }));
    return () => {
      live = false;
    };
  }, [answered, refresh]);
  return state;
}
