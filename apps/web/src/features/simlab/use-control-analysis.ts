import type { ControlAnalysis, ControlConfig } from '@kinetix/science-core/control';
import { useEffect, useRef, useState } from 'react';
import type { ControlResponse } from './control.worker';

export type ControlStatus = 'loading' | 'ready' | 'error';

export interface ControlResultState {
  status: ControlStatus;
  result: ControlAnalysis | null;
  error: string | null;
}

/** Exécute RK4 et les réponses fréquentielles hors du thread React. */
export function useControlAnalysis(config: ControlConfig): ControlResultState {
  const requestSequence = useRef(0);
  const [state, setState] = useState<ControlResultState>({ status: 'loading', result: null, error: null });

  useEffect(() => {
    let live = true;
    let worker: Worker | null = null;
    const requestId = ++requestSequence.current;
    setState({ status: 'loading', result: null, error: null });
    const fail = (message: string) => {
      if (live) setState({ status: 'error', result: null, error: message });
    };
    if (typeof Worker === 'undefined') {
      fail('Web Worker indisponible : le calcul RK4 ne peut pas être lancé.');
      return () => {
        live = false;
      };
    }
    try {
      worker = new Worker(new URL('./control.worker.ts', import.meta.url), { type: 'module' });
      worker.addEventListener('message', (event: MessageEvent<ControlResponse>) => {
        if (!live || requestId !== requestSequence.current) return;
        const response = event.data;
        if ('error' in response || !response.result || !Array.isArray(response.result.samples)) {
          fail('error' in response ? response.error : 'Réponse du worker RK4 invalide.');
          worker?.terminate();
          return;
        }
        setState({ status: 'ready', result: response.result, error: null });
        worker?.terminate();
      });
      worker.addEventListener('error', (event) => {
        event.preventDefault();
        fail(event.message || 'Le worker RK4 a échoué.');
        worker?.terminate();
      });
      worker.postMessage(config);
    } catch (cause) {
      fail(cause instanceof Error ? cause.message : 'Impossible de créer le worker RK4.');
    }
    return () => {
      live = false;
      worker?.terminate();
    };
  }, [config]);

  return state;
}
