import {
  executeWorkflow,
  type SessionMemory,
  type StepResult,
  validateWorkflow,
  type Workflow,
  type WorkflowRun,
} from '@kinetix/agents-core';
import { useCallback, useMemo, useRef, useState } from 'react';
import { askSpark } from '@/lib/api';
import { useReducedMotion } from '@/shared/use-reduced-motion';
import { useHealthStore } from '@/store/health';
import type { NodeStatus } from './graph';

const PACE_MS = 260;

/** Exécute le workflow dans le navigateur et suit chaque nœud. */
export function useRun(workflow: Workflow) {
  const reducedMotion = useReducedMotion();
  const [steps, setSteps] = useState<StepResult[]>([]);
  const [running, setRunning] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [run, setRun] = useState<WorkflowRun | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const memory = useRef<SessionMemory>({});
  const problems = useMemo(() => validateWorkflow(workflow), [workflow]);

  const status = useMemo(() => {
    const map = new Map<string, NodeStatus>();
    for (const step of steps) {
      map.set(step.nodeId, step.status);
      for (const id of step.used) map.set(id, 'success');
    }
    if (running) map.set(running, 'running');
    return map;
  }, [steps, running]);

  const reset = useCallback(() => {
    setSteps([]);
    setRun(null);
    setFailure(null);
  }, []);

  const start = async (input: string) => {
    reset();
    setBusy(true);
    const calm = reducedMotion;
    try {
      const result = await executeWorkflow(workflow, input, {
        memory: memory.current,
        askServer: askSpark,
        paceMs: calm ? 0 : PACE_MS,
        onStart: setRunning,
        onStep: (step) => setSteps((s) => [...s, step]),
      });
      setRun(result);
    } catch (error) {
      setFailure((error as Error).message);
    } finally {
      setRunning(null);
      setBusy(false);
      void useHealthStore.getState().refresh();
    }
  };
  return { steps, status, busy, run, failure, problems, start, reset };
}
