import type { LabProject } from '@kinetix/modeling-core';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { gridLayout, type LayoutRequest } from './layout';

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
    let cancelled = false;
    const fallback = (message: string) => {
      console.error('Layout ELK indisponible.', message);
      applyPositions(gridLayout(request.nodes));
      setStatus('error');
      setError(message);
    };
    void (async () => {
      try {
        const { runElkLayout } = await import('./elk-layout');
        const positions = await runElkLayout(request);
        if (cancelled || id !== currentRequest.current) return;
        applyPositions(positions);
        setStatus('ready');
        setError(null);
      } catch (cause) {
        if (cancelled || id !== currentRequest.current) return;
        fallback(cause instanceof Error ? cause.message : 'ELK a retourné une erreur inconnue.');
      }
    })();
    return () => {
      cancelled = true;
      currentRequest.current += 1;
    };
  }, [topology, revision, applyPositions]);

  return { status, error, rerun };
}
