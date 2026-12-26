/// <reference lib="webworker" />
import { analyseControl, type ControlAnalysis, type ControlConfig } from '@kinetix/science-core/control';

export type ControlResponse = { result: ControlAnalysis } | { error: string };

const context = self as unknown as DedicatedWorkerGlobalScope;
context.addEventListener('message', (event: MessageEvent<ControlConfig>) => {
  try {
    const result = analyseControl(event.data);
    const response: ControlResponse = { result };
    context.postMessage(response);
  } catch (cause) {
    const response: ControlResponse = {
      error: cause instanceof Error ? cause.message : 'Le calcul RK4 a échoué.',
    };
    context.postMessage(response);
  }
});
