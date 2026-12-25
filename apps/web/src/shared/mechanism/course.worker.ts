/// <reference lib="webworker" />
import { findMechanism, type Params } from '@kinetix/domain-kinematics';
import { type Sample, samplesFor } from './course';

export interface CourseRequest {
  id: string;
  params: Params;
}

export type CourseResponse = { samples: Sample[] } | { error: string };

const context = self as unknown as DedicatedWorkerGlobalScope;

context.addEventListener('message', (event: MessageEvent<CourseRequest>) => {
  const { id, params } = event.data;
  try {
    const def = findMechanism(id);
    if (!def) throw new Error(`Mécanisme inconnu dans le worker : ${id}.`);
    const response: CourseResponse = { samples: samplesFor(def, params) };
    context.postMessage(response);
  } catch (cause) {
    const response: CourseResponse = {
      error: cause instanceof Error ? cause.message : 'Le calcul de la course a échoué.',
    };
    context.postMessage(response);
  }
});
