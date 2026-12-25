import { LIBRARY, type MechanismDef, type Params } from '@kinetix/domain-kinematics';
import { useEffect, useState } from 'react';
import { type Sample, samplesFor } from './course';
import type { CourseRequest, CourseResponse } from './course.worker';

export type CourseStatus = 'loading' | 'ready' | 'fallback' | 'error';

export interface CourseSamples {
  key: string;
  samples: Sample[];
  status: CourseStatus;
  error: string | null;
}

const loading = (key: string): CourseSamples => ({ key, samples: [], status: 'loading', error: null });

/**
 * Calcule les 181 poses hors du thread React pour les mécanismes de la bibliothèque.
 * Un repli local reste possible, mais son origine est affichée par l'atelier.
 */
export function useCourseSamples(def: MechanismDef, params: Params): CourseSamples {
  const key = `${def.id}:${JSON.stringify(params)}`;
  const [result, setResult] = useState<CourseSamples>(() => loading(key));

  useEffect(() => {
    let live = true;
    let worker: Worker | null = null;
    const currentKey = key;
    const fallback = (message: string) => {
      try {
        const samples = samplesFor(def, params);
        if (live) setResult({ key: currentKey, samples, status: 'fallback', error: message });
      } catch (cause) {
        if (live)
          setResult({
            key: currentKey,
            samples: [],
            status: 'error',
            error: cause instanceof Error ? cause.message : String(cause),
          });
      }
    };

    setResult((previous) => (previous.key === currentKey ? previous : loading(currentKey)));

    // Les définitions issues de l'IA contiennent des fonctions : seules les définitions de la
    // bibliothèque peuvent être désérialisées par un worker sans inventer un second modèle.
    if (!LIBRARY.some((item) => item === def) || typeof Worker === 'undefined') {
      fallback('Calcul local : le worker de course n’est pas disponible pour ce modèle.');
      return () => {
        live = false;
      };
    }

    try {
      worker = new Worker(new URL('./course.worker.ts', import.meta.url), { type: 'module' });
      worker.addEventListener('message', (event: MessageEvent<CourseResponse>) => {
        if (!live) return;
        const response = event.data;
        if ('error' in response) {
          fallback(response.error);
          worker?.terminate();
          return;
        }
        if (!Array.isArray(response.samples)) {
          fallback('Le worker de course a renvoyé une réponse invalide.');
          worker?.terminate();
          return;
        }
        setResult({ key: currentKey, samples: response.samples, status: 'ready', error: null });
        worker?.terminate();
      });
      worker.addEventListener('error', (event) => {
        event.preventDefault();
        if (!live) return;
        fallback(event.message || 'Le worker de course a échoué.');
        worker?.terminate();
      });
      const request: CourseRequest = { id: def.id, params };
      worker.postMessage(request);
    } catch (cause) {
      fallback(cause instanceof Error ? cause.message : 'Impossible de créer le worker de course.');
    }

    return () => {
      live = false;
      worker?.terminate();
    };
  }, [def, key, params]);

  return result.key === key ? result : loading(key);
}
