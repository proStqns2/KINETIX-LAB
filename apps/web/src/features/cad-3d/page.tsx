import { defaultParams, findMechanism } from '@kinetix/domain-kinematics';
import { Badge, Button, Slider } from '@kinetix/ui';
import { Box, RotateCcw, Upload } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { download } from '@/lib/download';
import { Link, useNavigate, useSearch } from '@/navigation';
import { computeCadMetrics, toGltf, toObj, toStl } from '@/shared/cad/geometry';
import { cadModelFromSearch } from '@/shared/cad/mechanism';
import { type CadPart, type EditablePrimitiveKind, modelCode, parseCadModel } from '@/shared/cad/model';
import { useCad } from '@/shared/cad/store';
import { CadViewport } from '@/shared/cad/viewport';
import { useReducedMotion } from '@/shared/use-reduced-motion';
import { PartInspector } from './part-inspector';

const KINDS: readonly { kind: EditablePrimitiveKind; label: string }[] = [
  { kind: 'box', label: 'Cube' },
  { kind: 'cylinder', label: 'Cylindre' },
  { kind: 'sphere', label: 'Sphère' },
];

type ViewMode = 'solid' | 'wireframe' | 'exploded';
type MeshFormat = 'stl' | 'obj' | 'gltf';

const slug = (value: string): string =>
  value
    .toLowerCase()
    .replaceAll(' ', '-')
    .replace(/[^a-z0-9_-]/g, '');

export default function CadPage() {
  const model = useCad((state) => state.model);
  const selectedId = useCad((state) => state.selectedId);
  const select = useCad((state) => state.select);
  const setModel = useCad((state) => state.setModel);
  const updatePart = useCad((state) => state.updatePart);
  const addPart = useCad((state) => state.addPart);
  const duplicatePart = useCad((state) => state.duplicatePart);
  const removePart = useCad((state) => state.removePart);
  const reset = useCad((state) => state.reset);
  const [mode, setMode] = useState<ViewMode>('solid');
  const [autoRotate, setAutoRotate] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const reducedMotion = useReducedMotion();
  const cadSearch = useSearch({ from: '/cad-3d' });
  const navigate = useNavigate({ from: '/cad-3d' });
  const sourceKey = JSON.stringify(cadSearch);
  const sourceDef = cadSearch.m ? findMechanism(cadSearch.m) : undefined;
  const sourceParams = sourceDef
    ? Object.fromEntries(
        sourceDef.params.map((parameter) => {
          const value = Number(cadSearch[parameter.id]);
          return [
            parameter.id,
            cadSearch[parameter.id] !== undefined && Number.isFinite(value) ? value : parameter.default,
          ];
        }),
      )
    : {};
  const sourceDriver = sourceDef ? sourceDef.driver({ ...defaultParams(sourceDef), ...sourceParams }) : null;
  const sourcePose = typeof cadSearch.theta === 'number' ? cadSearch.theta : (sourceDriver?.min ?? 0);

  useEffect(() => {
    const raw = JSON.parse(sourceKey) as Record<string, unknown>;
    if (!raw.m) return;
    try {
      setModel(cadModelFromSearch(raw));
      setNotice(`CAO synchronisée avec SI-Spark à la pose θ₁ = ${raw.theta ?? 'début de course'}.`);
      setError(null);
    } catch (cause) {
      setError(`Synchronisation CAO refusée : ${cause instanceof Error ? cause.message : String(cause)}`);
    }
  }, [sourceKey, setModel]);

  const selected = model.parts.find((part) => part.id === selectedId) ?? null;
  const metrics = useMemo(() => computeCadMetrics(model, mode === 'exploded'), [model, mode]);
  const wireframe = mode === 'wireframe';
  const exploded = mode === 'exploded';

  const guard = (action: () => void) => {
    try {
      action();
      setError(null);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      setError(message);
      console.error('Action CAO impossible.', cause);
    }
  };
  const changePart = (patch: Partial<CadPart>) => {
    if (!selected) return;
    guard(() => updatePart(selected.id, patch));
  };
  const exportModel = () =>
    guard(() => {
      const canonical = parseCadModel(model);
      download(modelCode(canonical), `${slug(canonical.name)}.json`, 'application/json');
      setNotice('Modèle JSON exporté.');
    });
  const exportMesh = (format: MeshFormat) =>
    guard(() => {
      const canonical = parseCadModel(model);
      if (format === 'stl') download(toStl(canonical, exploded), `${slug(canonical.name)}.stl`, 'model/stl');
      if (format === 'obj') download(toObj(canonical, exploded), `${slug(canonical.name)}.obj`, 'text/plain');
      if (format === 'gltf')
        download(toGltf(canonical, exploded), `${slug(canonical.name)}.gltf`, 'model/gltf+json');
      setNotice(`Maillage ${format.toUpperCase()} exporté depuis ${metrics.triangles} triangles.`);
    });
  const importModel = async (fileChosen: File | undefined) => {
    if (!fileChosen) return;
    try {
      const parsed = parseCadModel(JSON.parse(await fileChosen.text()));
      setModel(parsed);
      setNotice(`Modèle « ${parsed.name} » importé.`);
      setError(null);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      setError(`Import refusé : ${message}`);
    } finally {
      if (file.current) file.current.value = '';
    }
  };

  return (
    <div className="flex flex-col">
      <header className="border-line border-b px-4 py-5 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Badge tone="ok">3D paramétrique · local</Badge>
            <h1 className="mt-3 font-bold font-wide text-3xl">CAO 3D · Atelier de pièces</h1>
            <p className="mt-2 max-w-2xl text-ink-muted">
              Construisez des solides depuis leurs dimensions, masquez les pièces et exportez le maillage
              réellement calculé. La vue WebGL est optionnelle.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" asChild>
              <Link to="/ide-3d">Ouvrir dans l’IDE</Link>
            </Button>
            <Button size="sm" variant="ghost" onClick={() => file.current?.click()}>
              <Upload size={16} aria-hidden="true" /> Importer
            </Button>
            <input
              ref={file}
              type="file"
              accept="application/json,.json"
              className="hidden"
              aria-label="Importer un modèle JSON"
              onChange={(event) => void importModel(event.currentTarget.files?.[0])}
            />
            <Button size="sm" onClick={exportModel}>
              Exporter JSON
            </Button>
          </div>
        </div>
      </header>

      {sourceDef && sourceDriver && (
        <section aria-label="Synchronisation SI-Spark" className="border-line border-b px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Pose synchronisée · {sourceDef.name}</h2>
              <p className="text-ink-muted text-sm">
                Le curseur reconstruit les primitives CAO depuis le solveur, sans modifier le schéma source.
              </p>
            </div>
            <Button size="sm" variant="ghost" asChild>
              <Link to="/spark" search={{ m: sourceDef.id }}>
                Retour à SI-Spark
              </Link>
            </Button>
          </div>
          <div className="mt-3 max-w-3xl">
            <Slider
              label={
                sourceDriver.unit === '°' ? 'θ₁ synchronisée avec SI-Spark' : 'Paramètre d’entrée synchronisé'
              }
              value={Math.min(sourceDriver.max, Math.max(sourceDriver.min, sourcePose))}
              min={sourceDriver.min}
              max={sourceDriver.max}
              step={sourceDriver.max > sourceDriver.min ? (sourceDriver.max - sourceDriver.min) / 360 : 1}
              valueText={`${sourcePose} ${sourceDriver.unit}`}
              disabled={sourceDriver.max === sourceDriver.min}
              onChange={(next) => void navigate({ search: { ...cadSearch, theta: next }, replace: true })}
            />
          </div>
        </section>
      )}

      <div className="grid flex-1 lg:grid-cols-[16rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)_20rem]">
        <aside
          aria-label="Bibliothèque de pièces"
          className="border-line border-b p-4 lg:border-r lg:border-b-0"
        >
          <h2 className="font-semibold">Ajouter une pièce</h2>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {KINDS.map(({ kind, label }) => (
              <Button key={kind} size="sm" onClick={() => guard(() => addPart(kind))}>
                <Box size={15} aria-hidden="true" /> {label}
              </Button>
            ))}
          </div>
          <div className="mt-6 flex items-center justify-between gap-2">
            <h2 className="font-semibold">Pièces ({model.parts.length})</h2>
            <span className="text-ink-muted text-xs tnum">{metrics.vertices} sommets</span>
          </div>
          <ul className="modeling-scroll mt-3 max-h-[32rem] space-y-1 overflow-y-auto">
            {model.parts.map((part) => (
              <li key={part.id} className="flex items-center gap-1 rounded-md hover:bg-elevated">
                <button
                  type="button"
                  aria-pressed={part.id === selectedId}
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-md border border-transparent px-3 py-2 text-left aria-pressed:border-line-strong aria-pressed:bg-elevated"
                  onClick={() => select(part.id)}
                >
                  <span
                    className="size-3 shrink-0 rounded-full border border-white/30"
                    style={{ backgroundColor: part.color }}
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm">{part.name}</span>
                    <span className="block text-ink-muted text-xs">
                      {part.kind}
                      {part.visible === false ? ' · masquée' : ''}
                    </span>
                  </span>
                </button>
                <input
                  type="checkbox"
                  className="mr-2 size-4 accent-[var(--k-accent-fill)]"
                  aria-label={`${part.visible === false ? 'Afficher' : 'Masquer'} ${part.name}`}
                  checked={part.visible !== false && part.suppressed !== true}
                  onChange={(event) =>
                    guard(() =>
                      updatePart(part.id, { visible: event.currentTarget.checked, suppressed: false }),
                    )
                  }
                />
              </li>
            ))}
          </ul>
          <section aria-labelledby="cad-metrics-title" className="mt-5 border-line border-t pt-4">
            <h2 id="cad-metrics-title" className="font-semibold">
              Métriques du maillage
            </h2>
            <dl className="mt-2 grid grid-cols-2 gap-2 text-xs">
              <div>
                <dt className="text-ink-muted">Volume</dt>
                <dd className="font-mono tnum">{metrics.volumeMm3.toFixed(2)} mm³</dd>
              </div>
              <div>
                <dt className="text-ink-muted">Masse</dt>
                <dd className="font-mono tnum">{metrics.massKg.toFixed(6)} kg</dd>
              </div>
              <div>
                <dt className="text-ink-muted">Triangles</dt>
                <dd className="font-mono tnum">{metrics.triangles}</dd>
              </div>
              <div>
                <dt className="text-ink-muted">Arêtes ouvertes</dt>
                <dd className="font-mono tnum">{metrics.boundaryEdges}</dd>
              </div>
            </dl>
            <p className="mt-2 text-ink-muted text-xs">
              Masse = volume × densité du matériau, en unités mm/kg.
            </p>
          </section>
        </aside>

        <section
          aria-label="Vue et outils du modèle"
          className="flex min-w-0 flex-col border-line border-b p-4 lg:border-r lg:border-b-0 xl:border-b-0"
        >
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'solid', label: 'Solide' },
                { id: 'wireframe', label: 'Fil de fer' },
                { id: 'exploded', label: 'Éclaté' },
              ] as const
            ).map((item) => (
              <Button
                key={item.id}
                size="sm"
                variant={mode === item.id ? 'primary' : 'secondary'}
                aria-pressed={mode === item.id}
                onClick={() => setMode(item.id)}
              >
                {item.label}
              </Button>
            ))}
            <Button
              size="sm"
              variant={autoRotate ? 'primary' : 'secondary'}
              aria-pressed={autoRotate}
              onClick={() => setAutoRotate((value) => !value)}
            >
              Rotation auto
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setResetKey((value) => value + 1)}>
              <RotateCcw size={15} aria-hidden="true" /> Recentrer
            </Button>
            <span className="ml-auto text-ink-muted text-xs">Glissez pour orbiter · molette pour zoomer</span>
          </div>
          <div className="h-[28rem] min-h-80 flex-1 sm:h-[34rem] xl:h-auto">
            <CadViewport
              model={model}
              selectedId={selectedId}
              onSelect={select}
              wireframe={wireframe}
              exploded={exploded}
              autoRotate={autoRotate}
              reducedMotion={reducedMotion}
              resetKey={resetKey}
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-ink-muted text-sm" aria-live="polite">
              {notice ?? `${model.parts.length} pièces · modèle enregistré dans ce navigateur.`}
            </p>
            <Button size="sm" variant="ghost" onClick={() => guard(() => reset())}>
              Modèle de démonstration
            </Button>
          </div>
          <fieldset className="mt-3 flex flex-wrap gap-2" aria-label="Exports de maillage">
            <Button size="sm" variant="ghost" onClick={() => exportMesh('stl')}>
              Exporter STL
            </Button>
            <Button size="sm" variant="ghost" onClick={() => exportMesh('obj')}>
              Exporter OBJ
            </Button>
            <Button size="sm" variant="ghost" onClick={() => exportMesh('gltf')}>
              Exporter glTF
            </Button>
          </fieldset>
          {error && (
            <p role="alert" className="mt-3 text-danger text-sm">
              {error}
            </p>
          )}
        </section>

        <aside aria-label="Inspecteur de pièce" className="border-line lg:col-span-2 xl:col-span-1">
          {selected ? (
            <PartInspector
              key={selected.id}
              part={selected}
              onChange={changePart}
              onDuplicate={() => guard(() => duplicatePart(selected.id))}
              onRemove={() => guard(() => removePart(selected.id))}
            />
          ) : (
            <div className="p-4">
              <h2 className="font-semibold">Aucune pièce sélectionnée</h2>
              <p className="mt-2 text-ink-muted text-sm">
                Choisissez une pièce dans la bibliothèque ou cliquez sur la vue.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
