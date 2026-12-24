import { type LabProject, LabProject as LabProjectSchema, labSearchFor } from '@kinetix/modeling-core';
import { Badge, Button } from '@kinetix/ui';
import { useState } from 'react';
import { copyText, download } from '@/lib/download';
import { renderProjectSvg } from './svg';

interface ExportsProps {
  project: LabProject;
  onNotice: (text: string, tone?: 'ok' | 'danger') => void;
}

const errorMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error));

export function ExportsPanel({ project, onNotice }: ExportsProps) {
  const [error, setError] = useState<string | null>(null);
  const guard = (action: () => void | Promise<void>) => {
    void (async () => {
      try {
        await action();
        setError(null);
      } catch (cause) {
        console.error('Export du laboratoire impossible.', cause);
        const text = errorMessage(cause);
        setError(text);
        onNotice(text, 'danger');
      }
    })();
  };
  const exportJson = () =>
    guard(() => {
      const canonical = LabProjectSchema.parse(project);
      download(JSON.stringify(canonical, null, 2), `${canonical.projectMeta.id}.json`, 'application/json');
      onNotice('JSON canonique exporté.');
    });
  const exportSvg = () =>
    guard(() => {
      download(renderProjectSvg(project), `${project.projectMeta.id}.svg`, 'image/svg+xml');
      onNotice('SVG vectoriel assaini exporté.');
    });
  const copyLink = () =>
    guard(async () => {
      const search = new URLSearchParams();
      for (const [key, value] of Object.entries(labSearchFor(project))) {
        if (value !== undefined) search.set(key, String(value));
      }
      const ok = await copyText(`${location.origin}/sysml?${search.toString()}`);
      if (!ok) throw new Error('Copie refusée par le navigateur ; utilisez l’adresse du laboratoire.');
      onNotice('Lien du laboratoire copié.');
    });
  return (
    <section className="border-line border-t p-4" aria-labelledby="exports-title">
      <div className="flex items-center justify-between gap-2">
        <h2 id="exports-title" className="font-semibold">
          Exports
        </h2>
        <Badge tone="neutral">local</Badge>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" onClick={exportJson}>
          JSON canonique
        </Button>
        <Button size="sm" onClick={exportSvg}>
          SVG assaini
        </Button>
        <Button size="sm" variant="ghost" onClick={copyLink}>
          Copier le lien
        </Button>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <Button size="sm" disabled title="L’export SysML v2 n’est pas implémenté.">
          SysML v2
        </Button>
        <Badge tone="neutral">bientôt</Badge>
      </div>
      <p className="mt-2 text-ink-muted text-xs">
        SysML v2 non implémenté : aucun fichier fictif n’est produit.
      </p>
      {error && (
        <p role="alert" className="mt-3 text-danger text-sm">
          {error}
        </p>
      )}
    </section>
  );
}
