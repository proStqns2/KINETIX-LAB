/// <reference lib="webworker" />
import {
  findIsostatic,
  findMechanism,
  genericState,
  type IsostaticResult,
  type Params,
} from '@kinetix/domain-kinematics';

export interface IsostaticRequest {
  id: string;
  params: Params;
}

export type IsostaticResponse = { result: IsostaticResult } | { error: string };

const context = self as unknown as DedicatedWorkerGlobalScope;

context.addEventListener('message', (event: MessageEvent<IsostaticRequest>) => {
  try {
    const def = findMechanism(event.data.id);
    if (!def) throw new Error(`Mécanisme inconnu dans le worker : ${event.data.id}.`);
    const result = findIsostatic(genericState(def, event.data.params), 3);
    const response: IsostaticResponse = { result };
    context.postMessage(response);
  } catch (cause) {
    const response: IsostaticResponse = {
      error: cause instanceof Error ? cause.message : 'La recherche isostatique a échoué.',
    };
    context.postMessage(response);
  }
});
