import type { LabProject } from '@kinetix/modeling-core';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { gridLayout, type LayoutRequest, type LayoutResponse } from './layout';

export type LayoutStatus = 'idle' | 'loading' | 'ready' | 'error';
let requestSequence = 0;

type LayoutInput = Omit<LayoutRequest, 'requestId'>;

/** Une requête ELK par changement de topologie ou de vue ; les positions ne relancent pas ELK. */
export function useElkLayout(
  project: LabProject,
  applyPositions: (positions: Record<string, { x: number; y: number }>) => void,
): { status: LayoutStatus; error: string | null; rerun: () => void } {
  const [status, setStatus] = useState<LayoutStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const currentRequest = useRef(0);
  const topology = useMemo(
    () =>
      JSON.stringify({
        mode: project.projectMeta.mode,
        nodes: project.nodes.map((node) => ({ id: node.id, kind: node.kind })),
        edges: project.edges.map((edge) => ({ id: edge.id, source: edge.source, target: edge.target })),
      }),
    [project.projectMeta.mode, project.nodes, project.edges],
  );

  const rerun = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    const input = JSON.parse(topology) as LayoutInput;
    const request: LayoutRequest = {
      ...input,
      requestId: `elk-${Date.now().toString(36)}-${(++requestSequence).toString(36)}-${revision}`,
    };
    const id = ++currentRequest.current;
    if (request.nodes.length === 0) {
      applyPositions({});
      setStatus('ready');
      setError(null);
      return;
    }
    setStatus('loading');
    setError(null);
    let worker: Worker | null = null;
    const fallback = (message: string) => {
      console.error('Layout ELK indisponible.', message);
      applyPositions(gridLayout(request.nodes));
      setStatus('error');
      setError(message);
    };
    try {
      worker = new Worker(new URL('./layout.worker.ts', import.meta.url), { type: 'module' });
      worker.addEventListener('message', (event: MessageEvent<LayoutResponse>) => {
        const response = event.data;
        if (id !== currentRequest.current || response.requestId !== request.requestId) return;
        if ('error' in response) {
          fallback(response.error);
          return;
        }
        applyPositions(response.positions);
        setStatus('ready');
        setError(null);
        worker?.terminate();
      });
      worker.addEventListener('error', (event) => {
        if (id !== currentRequest.current) return;
        fallback(event.message || 'Le worker ELK a échoué.');
        worker?.terminate();
      });
      worker.postMessage(request);
    } catch (cause) {
      fallback(cause instanceof Error ? cause.message : 'Impossible de créer le worker ELK.');
    }
    return () => {
      currentRequest.current += 1;
      worker?.terminate();
    };
  }, [topology, revision, applyPositions]);

  return { status, error, rerun };
}
