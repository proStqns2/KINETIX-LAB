import { defaultParams, LIBRARY, type MechanismDef, type Params } from '@kinetix/domain-kinematics';
import { Badge, Button, Slider } from '@kinetix/ui';
import { Link } from '@tanstack/react-router';
import { useRef, useState } from 'react';
import { download } from '@/lib/download';
import { formatValue } from '@/lib/format';
import { modelCode, modelStats, parseCadModel } from '@/shared/cad/model';
import { useCad } from '@/shared/cad/store';
import { MechanismSelect, ParameterControls } from '@/shared/mechanism/controls';
import { csvFor } from '@/shared/mechanism/course';
import { MechanismPreview } from '@/shared/mechanism/preview';
import { TpWorkbench } from '@/shared/tp/tp-workbench';
import { useLab } from '@/store/lab';
import { exportStem, mechanismDocument, slugify } from './manifest';

type Notice = { text: string; tone: 'ok' | 'danger' } | null;

function MechanismExport({ def }: { def: MechanismDef }) {
  const [params, setParams] = useState<Params>(() => defaultParams(def));
  const [pose, setPose] = useState(() => def.driver(params).min);
  const [notice, setNotice] = useState<Notice>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const open = useLab((state) => state.open);
  const driver = def.driver(params);
  const problem = def.check(params);
  const q = Math.min(driver.max, Math.max(driver.min, pose));
  const state = problem ? null : def.at(params, q);
  const stem = exportStem(def, q);

  const source = async () => {
    const node = svgRef.current;
    if (!node) throw new Error('Le schéma n’est pas affiché.');
    const { serializeSvg } = await import('@kinetix/viz/export');
    const background = getComputedStyle(node).getPropertyValue('--k-surface').trim();
    return {
      text: serializeSvg(node, background),
      width: node.clientWidth || 720,
      height: node.clientHeight || 420,
    };
  };

  const exportFile = async (format: 'SVG' | 'PNG' | 'TikZ' | 'CSV' | 'JSON') => {
    try {
      if (!state) throw new Error(problem ?? 'Le modèle ne peut pas être exporté.');
      if (format === 'SVG' || format === 'PNG') {
        const { text, width, height } = await source();
        if (format === 'SVG') download(text, `${stem}.svg`, 'image/svg+xml');
        else {
          const { rasterize } = await import('@kinetix/viz/export');
          download(await rasterize(text, width, height, 2), `${stem}.png`);
        }
      } else if (format === 'TikZ') {
        const { toTikz } = await import('@kinetix/viz/export');
        download(toTikz(state, def.name), `${stem}.tex`, 'text/x-tex');
      } else if (format === 'CSV') {
        download(csvFor(def, params), `${def.id}-course.csv`, 'text/csv');
      } else {
        download(mechanismDocument(def, params, q), `${stem}.json`, 'application/json');
      }
      setNotice({ text: `${format} exporté avec la pose affichée.`, tone: 'ok' });
    } catch (cause) {
      setNotice({
        text: `${format} : ${cause instanceof Error ? cause.message : String(cause)}`,
        tone: 'danger',
      });
    }
  };

  if (problem || !state) {
    return (
      <p role="alert" className="m-4 rounded-md border border-warn p-4 text-warn">
        {problem ?? 'Le modèle ne peut pas être exporté.'}
      </p>
    );
  }

  return (
    <div className="grid min-w-0 gap-6 p-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(20rem,1fr)]">
      <section aria-labelledby="preview-export-title" className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="preview-export-title" className="font-semibold text-xl">
              Aperçu de la pose
            </h2>
            <p className="mt-1 text-ink-muted text-sm">
              {def.name} · {formatValue(q, driver.unit)}
            </p>
          </div>
          <Button size="sm" variant="ghost" asChild>
            <Link to="/cinematique">Ouvrir l’étude</Link>
          </Button>
        </div>
        <MechanismPreview
          def={def}
          params={params}
          q={q}
          svgRef={svgRef}
          className="h-auto w-full rounded-lg border border-line"
        />
        <div className="mt-4">
          <div className="flex items-center justify-between gap-3 text-sm">
            <label htmlFor="export-pose">Position d’export</label>
            <output htmlFor="export-pose" className="font-mono tnum">
              {formatValue(q, driver.unit)}
            </output>
          </div>
          <Slider
            id="export-pose"
            label="Position du fichier exporté"
            value={q}
            min={driver.min}
            max={driver.max}
            step={driver.max > driver.min ? (driver.max - driver.min) / 360 : 1}
            valueText={formatValue(q, driver.unit)}
            disabled={driver.max === driver.min}
            onChange={setPose}
          />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {(['SVG', 'PNG', 'TikZ', 'CSV', 'JSON'] as const).map((format) => (
            <Button key={format} size="sm" onClick={() => void exportFile(format)}>
              {format}
            </Button>
          ))}
        </div>
        {notice && (
          <p
            role={notice.tone === 'danger' ? 'alert' : 'status'}
            className={`mt-3 text-sm ${notice.tone === 'danger' ? 'text-danger' : 'text-ok'}`}
          >
            {notice.text}
          </p>
        )}
      </section>

      <aside aria-label="Configuration et document d’export" className="min-w-0">
        <h2 className="font-semibold text-xl">Configuration</h2>
        <div className="mt-4">
          <ParameterControls
            def={def}
            params={params}
            onChange={(id, value) => setParams((current) => ({ ...current, [id]: value }))}
          />
        </div>
        <Button size="sm" variant="ghost" className="mt-4" asChild>
          <Link to="/spark" onClick={() => open(def.id, params)}>
            Ouvrir dans SI-Spark
          </Link>
        </Button>
        <details className="mt-5 border-line border-t pt-4">
          <summary className="cursor-pointer font-semibold">Aperçu du JSON</summary>
          <pre className="mt-3 max-h-96 overflow-auto rounded-md bg-sunken p-3 text-xs">
            {mechanismDocument(def, params, q)}
          </pre>
        </details>
        <p className="mt-4 text-ink-muted text-sm">
          Les fichiers sont générés localement. Le CSV contient 181 positions sur toute la course.
        </p>
      </aside>
    </div>
  );
}

function CadExport() {
  const model = useCad((state) => state.model);
  const [notice, setNotice] = useState<Notice>(null);
  const stats = modelStats(model);
  const exportJson = () => {
    try {
      const canonical = parseCadModel(model);
      download(modelCode(canonical), `${slugify(canonical.name)}.json`, 'application/json');
      setNotice({ text: 'Modèle CAO exporté en JSON.', tone: 'ok' });
    } catch (cause) {
      setNotice({ text: cause instanceof Error ? cause.message : String(cause), tone: 'danger' });
    }
  };
  return (
    <section aria-labelledby="cad-export-title" className="mx-auto w-full max-w-5xl p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="cad-export-title" className="font-semibold text-xl">
            {model.name}
          </h2>
          <p className="mt-1 text-ink-muted text-sm">
            {model.parts.length} pièces · {stats.vertices} sommets
          </p>
        </div>
        <Button size="sm" asChild>
          <Link to="/cad-3d">Ouvrir la CAO</Link>
        </Button>
      </div>
      <div className="mt-5 overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">Pièces du modèle CAO</caption>
          <thead>
            <tr className="border-line border-b text-ink-muted text-xs">
              <th className="p-2">Pièce</th>
              <th className="p-2">Type</th>
              <th className="p-2">Position</th>
            </tr>
          </thead>
          <tbody>
            {model.parts.map((part) => (
              <tr key={part.id} className="border-line border-b">
                <td className="p-2">{part.name}</td>
                <td className="p-2">{part.kind}</td>
                <td className="p-2 font-mono text-xs tnum">
                  {part.position.map((value) => value.toFixed(2)).join(' · ')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Button size="sm" className="mt-5" onClick={exportJson}>
        Exporter JSON CAO
      </Button>
      {notice && (
        <p
          role={notice.tone === 'danger' ? 'alert' : 'status'}
          className={`mt-3 text-sm ${notice.tone === 'danger' ? 'text-danger' : 'text-ok'}`}
        >
          {notice.text}
        </p>
      )}
    </section>
  );
}

export default function ExportsPage() {
  const [tab, setTab] = useState<'mechanism' | 'cad' | 'rapports'>('mechanism');
  const [selectedId, setSelectedId] = useState(LIBRARY[0]?.id ?? '');
  const def = LIBRARY.find((item) => item.id === selectedId) ?? LIBRARY[0];
  if (!def) return <p role="alert">La bibliothèque de mécanismes est vide.</p>;
  return (
    <div className="flex flex-col">
      <header className="border-line border-b px-4 py-5 sm:px-6">
        <Badge tone="ok">Fichiers locaux · aucune fuite</Badge>
        <h1 className="mt-3 font-bold font-wide text-3xl">Exports · centre de fichiers</h1>
        <p className="mt-2 max-w-3xl text-ink-muted">
          Générez et relisez les fichiers du laboratoire à partir d’une configuration et d’une pose
          explicites.
        </p>
      </header>
      <div className="flex gap-2 border-line border-b px-4 py-3">
        <Button
          size="sm"
          variant={tab === 'mechanism' ? 'primary' : 'ghost'}
          aria-pressed={tab === 'mechanism'}
          onClick={() => setTab('mechanism')}
        >
          Mécanisme
        </Button>
        <Button
          size="sm"
          variant={tab === 'cad' ? 'primary' : 'ghost'}
          aria-pressed={tab === 'cad'}
          onClick={() => setTab('cad')}
        >
          CAO 3D
        </Button>
        <Button
          size="sm"
          variant={tab === 'rapports' ? 'primary' : 'ghost'}
          aria-pressed={tab === 'rapports'}
          onClick={() => setTab('rapports')}
        >
          Rapports TP
        </Button>
      </div>
      {tab === 'mechanism' ? (
        <>
          <div className="border-line border-b p-4">
            <div className="max-w-sm">
              <MechanismSelect value={def.id} onChange={setSelectedId} />
            </div>
          </div>
          <MechanismExport key={def.id} def={def} />
        </>
      ) : tab === 'cad' ? (
        <CadExport />
      ) : (
        <TpWorkbench />
      )}
    </div>
  );
}
