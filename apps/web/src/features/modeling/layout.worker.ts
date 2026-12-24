/// <reference lib="webworker" />
import ELK from 'elkjs/lib/elk.bundled.js';
import { type LayoutRequest, type LayoutResponse, toElkGraph } from './layout';

const elk = new ELK();
const context = self as unknown as DedicatedWorkerGlobalScope;

context.addEventListener('message', (event: MessageEvent<LayoutRequest>) => {
  const request = event.data;
  void (async () => {
    try {
      const graph = await elk.layout(toElkGraph(request));
      const positions = Object.fromEntries(
        (graph.children ?? []).map((node) => [node.id, { x: node.x ?? 0, y: node.y ?? 0 }]),
      );
      const response: LayoutResponse = { requestId: request.requestId, positions };
      context.postMessage(response);
    } catch (error) {
      const response: LayoutResponse = {
        requestId: request.requestId,
        error: error instanceof Error ? error.message : 'ELK a retourné une erreur inconnue.',
      };
      context.postMessage(response);
    }
  })();
});
