import {
  type LabProject,
  type LabSearch,
  labSearchFor,
  projectFromSparkSearch,
} from '@kinetix/modeling-core';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';

/** Le pont est bidirectionnel : l'arrivée d'une URL SI-Spark et les éditions du projet se répondent. */
export function useModelingAddress(
  project: LabProject,
  setProject: (project: LabProject) => void,
  onError: (message: string) => void,
): { error: string | null } {
  const search = useSearch({ from: '/sysml' });
  const navigate = useNavigate({ from: '/sysml' });
  const opened = useRef<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const searchKey = JSON.stringify(search);

  useEffect(() => {
    const hasBridgeValue = Object.keys(search).length > 0;
    if (!hasBridgeValue || opened.current === searchKey) return;
    opened.current = searchKey;
    try {
      const next = projectFromSparkSearch(project, search);
      if (JSON.stringify(next) !== JSON.stringify(project)) setProject(next);
      setError(null);
    } catch (cause) {
      const text = cause instanceof Error ? cause.message : String(cause);
      console.error('Adresse SI-Spark refusée.', cause);
      setError(text);
      onError(text);
    }
  }, [project, search, searchKey, setProject, onError]);

  useEffect(() => {
    let next: LabSearch;
    try {
      next = labSearchFor(project);
    } catch (cause) {
      const text = cause instanceof Error ? cause.message : String(cause);
      console.error('Adresse du laboratoire impossible à sérialiser.', cause);
      setError(text);
      return;
    }
    const nextKey = JSON.stringify(next);
    if (nextKey === searchKey) return;
    const timer = setTimeout(() => {
      opened.current = nextKey;
      void (async () => {
        try {
          await navigate({ search: next, replace: true, resetScroll: false });
          setError(null);
        } catch (cause) {
          const text = cause instanceof Error ? cause.message : String(cause);
          console.error('Navigation du laboratoire refusée.', cause);
          setError(text);
          onError(text);
        }
      })();
    }, 200);
    return () => clearTimeout(timer);
  }, [project, searchKey, navigate, onError]);

  return { error };
}
