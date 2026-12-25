import { defaultParams, LIBRARY } from '@kinetix/domain-kinematics';
import { applyIsoSync, type LabProject, repairProject, type SyncReport } from '@kinetix/modeling-core';
import { Badge, Button } from '@kinetix/ui';
import { useState } from 'react';

interface SynchronizationPanelProps {
  project: LabProject;
  onProject: (project: LabProject) => void;
  onNotice: (text: string, tone?: 'ok' | 'danger') => void;
}

/** Prévisualisation et application explicite de la passerelle, dans le store unique. */
export function SynchronizationPanel({ project, onProject, onNotice }: SynchronizationPanelProps) {
  const [mechanismId, setMechanismId] = useState(project.projectMeta.mechanismId ?? LIBRARY[0]?.id ?? '');
  const [theta, setTheta] = useState('');
  const [preview, setPreview] = useState<{ project: LabProject; report: SyncReport } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const read = (apply: boolean) => {
    try {
      const def = LIBRARY.find((item) => item.id === mechanismId);
      if (!def) throw new Error('Choisissez un mécanisme de bibliothèque.');
      const input = {
        schemaVersion: 1 as const,
        mechanismId: def.id,
        params: { ...defaultParams(def), ...project.projectMeta.params },
        ...(theta.trim() ? { thetaDeg: Number(theta) } : {}),
      };
      const next = applyIsoSync(project, input);
      setPreview(next);
      setError(null);
      if (apply) {
        onProject(next.project);
        onNotice(`Synchronisation appliquée : ${next.report.nodes} nœuds, ${next.report.edges} arêtes.`);
      }
    } catch (cause) {
      const text = cause instanceof Error ? cause.message : String(cause);
      setError(text);
      setPreview(null);
      onNotice(`Synchronisation ISO refusée : ${text}`, 'danger');
    }
  };

  const repair = () => {
    try {
      const result = repairProject(project);
      onProject(result.project);
      setPreview(null);
      onNotice(
        result.repairs.length
          ? `Réparation appliquée : ${result.repairs.length} correction(s) déterministe(s).`
          : 'Aucune réparation nécessaire.',
      );
    } catch (cause) {
      onNotice(`Réparation refusée : ${cause instanceof Error ? cause.message : String(cause)}`, 'danger');
    }
  };

  return (
    <section className="p-4" aria-labelledby="iso-sync-title">
      <div className="flex items-center justify-between gap-2">
        <h2 id="iso-sync-title" className="font-semibold text-lg">
          Synchronisation ISO 3952
        </h2>
        <Badge tone="neutral">local</Badge>
      </div>
      <p className="mt-1 text-ink-muted text-sm">
        Classes d’équivalence, liaisons et exigences dans le même graphe.
      </p>
      <label className="mt-3 block text-ink-muted text-sm" htmlFor="sync-mechanism">
        Mécanisme source
      </label>
      <select
        id="sync-mechanism"
        value={mechanismId}
        onChange={(event) => {
          setMechanismId(event.target.value);
          setPreview(null);
        }}
        className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-2 text-ink"
      >
        {LIBRARY.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
      <label className="mt-2 block text-ink-muted text-sm" htmlFor="sync-theta">
        Pose θ₁ (degrés, facultatif)
      </label>
      <input
        id="sync-theta"
        type="number"
        step="any"
        value={theta}
        onChange={(event) => setTheta(event.target.value)}
        className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-2 text-ink"
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="ghost" onClick={() => read(false)}>
          Prévisualiser
        </Button>
        <Button size="sm" onClick={() => read(true)}>
          Appliquer
        </Button>
        <Button size="sm" variant="ghost" onClick={repair}>
          Auto-réparer
        </Button>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-danger text-sm">
          {error}
        </p>
      )}
      {preview && (
        <p role="status" className="mt-3 rounded-md bg-sunken p-3 text-sm">
          Aperçu réel : {preview.report.nodes} nœuds · {preview.report.edges} arêtes ·{' '}
          {preview.report.requirements} exigence(s).
        </p>
      )}
    </section>
  );
}
