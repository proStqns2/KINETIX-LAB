import type { MechanismDef, Params, Space } from '@kinetix/domain-kinematics';
import { Button } from '@kinetix/ui';
import { Link } from '@tanstack/react-router';
import type { RefObject } from 'react';
import { copyText, download } from '@/lib/download';
import { formatValue } from '@/lib/format';
import { useLab } from '@/store/lab';
import { useProject } from '@/store/project';
import { sparkReport, sparkReportCsv } from './report';

interface ExportBarProps {
  def: MechanismDef;
  params: Params;
  q: number;
  svg: RefObject<SVGSVGElement | null>;
  space: Space;
}

export function ExportBar({ def, params, q, svg, space }: ExportBarProps) {
  const notify = useLab((s) => s.notify);
  const shareable = useProject((s) => !('spec' in s.project.models.mechanism));
  if (def.check(params)) return null;
  const state = def.at(params, q);

  const source = async (background: boolean): Promise<{ text: string; width: number; height: number }> => {
    const node = svg.current;
    if (!node) throw new Error("Le schéma n'est pas affiché.");
    const { serializeSvg } = await import('@kinetix/viz/export');
    const surface = background ? getComputedStyle(node).getPropertyValue('--k-surface').trim() : null;
    return { text: serializeSvg(node, surface), width: node.clientWidth, height: node.clientHeight };
  };
  const guard = async (name: string, work: () => void | Promise<void>) => {
    try {
      await work();
      notify(`${name} enregistré.`);
    } catch (error) {
      notify(`${name} : ${(error as Error).message}`, 'danger');
    }
  };
  const share = async () => {
    const query = new URLSearchParams({ m: def.id });
    for (const [key, value] of Object.entries(params)) query.set(key, String(value));
    if (space !== def.space) query.set('space', space);
    const ok = await copyText(`${location.origin}/spark?${query}`);
    notify(
      ok ? 'Lien copié.' : "Copie refusée : prenez le lien dans la barre d'adresse.",
      ok ? 'ok' : 'danger',
    );
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-line border-t px-4 py-3">
      <dl className="flex flex-wrap gap-x-6 gap-y-1">
        {state.outputs.map((o) => (
          <div key={o.label}>
            <dt className="text-ink-muted text-xs">{o.label}</dt>
            <dd className="min-w-20 font-mono text-sm tnum">{formatValue(o.value, o.unit)}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          onClick={() =>
            guard('SVG', async () => {
              const { text } = await source(true);
              download(text, `${def.id}.svg`, 'image/svg+xml');
            })
          }
        >
          SVG
        </Button>
        <Button
          size="sm"
          onClick={() =>
            guard('PNG', async () => {
              const { text, width, height } = await source(true);
              const { rasterize } = await import('@kinetix/viz/export');
              download(await rasterize(text, width, height, 2), `${def.id}.png`);
            })
          }
        >
          PNG
        </Button>
        <Button
          size="sm"
          onClick={() =>
            guard('TikZ', async () => {
              const { toTikz } = await import('@kinetix/viz/export');
              download(toTikz(state, def.name), `${def.id}.tex`);
            })
          }
        >
          TikZ
        </Button>
        <Button
          size="sm"
          disabled={!shareable}
          title={shareable ? undefined : "Un modèle proposé par l'IA ne tient pas dans une adresse."}
          onClick={share}
        >
          Copier le lien
        </Button>
        <Button
          size="sm"
          onClick={() =>
            guard('Rapport JSON', () => {
              const report = sparkReport(def, params, q, { space });
              download(`${JSON.stringify(report, null, 2)}\n`, `${def.id}-rapport.json`, 'application/json');
            })
          }
        >
          Rapport JSON
        </Button>
        <Button
          size="sm"
          onClick={() =>
            guard('Rapport CSV', () => {
              download(
                sparkReportCsv(sparkReport(def, params, q, { space })),
                `${def.id}-rapport.csv`,
                'text/csv',
              );
            })
          }
        >
          Rapport CSV
        </Button>
        {shareable && (
          <Button size="sm" variant="ghost" asChild>
            <Link to="/cad-3d" search={{ m: def.id, ...params, theta: q }}>
              CAO à cette pose
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}
