import type { AiHealth } from '@kinetix/spark-core';
import type { Tone } from '@kinetix/ui';
import { useEffect } from 'react';
import { create } from 'zustand';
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

interface HealthStore {
  state: HealthState;
  refresh: () => Promise<void>;
}

let generation = 0;

/** Source unique de l'état IA, partagée par le header, les ateliers et /status. */
export const useHealthStore = create<HealthStore>((set) => ({
  state: { kind: 'loading' },
  refresh: () => {
    const requested = ++generation;
    return (async () => {
      try {
        const { fetchHealth } = await import('@/lib/api');
        const health = await fetchHealth();
        if (requested === generation) set({ state: { kind: 'ready', health } });
      } catch (cause) {
        if (requested === generation)
          set({
            state: {
              kind: 'error',
              message: cause instanceof Error ? cause.message : String(cause),
            },
          });
      }
    })();
  },
}));

/**
 * Les composants se abonnent au même état. Les requêtes simultanées sont dédupliquées et une
 * relecture est déclenchée après un résultat IA ou sur demande explicite dans /status.
 */
export function useHealth(refresh = 0): HealthState {
  const state = useHealthStore((store) => store.state);
  const refreshHealth = useHealthStore((store) => store.refresh);
  const answered = useLab((store) => (store.outcome?.kind === 'ai' ? store.outcome : null));

  // biome-ignore lint/correctness/useExhaustiveDependencies: `answered` et `refresh` déclenchent volontairement la relecture.
  useEffect(() => {
    void refreshHealth();
  }, [answered, refresh, refreshHealth]);

  return state;
}
