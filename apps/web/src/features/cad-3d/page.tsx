import { Badge, Button } from '@kinetix/ui';
import { Link } from '@tanstack/react-router';
import { Box, RotateCcw, Upload } from 'lucide-react';
import { lazy, Suspense, useRef, useState } from 'react';
import { download } from '@/lib/download';
import { type CadPart, modelCode, modelStats, type PrimitiveKind, parseCadModel } from '@/shared/cad/model';
import { useCad } from '@/shared/cad/store';
import { useReducedMotion } from '@/shared/use-reduced-motion';
import { PartInspector } from './part-inspector';

const CadViewer = lazy(() => import('@/shared/cad/viewer').then((module) => ({ default: module.CadViewer })));

const KINDS: readonly { kind: PrimitiveKind; label: string }[] = [
  { kind: 'box', label: 'Cube' },
  { kind: 'cylinder', label: 'Cylindre' },
  { kind: 'sphere', label: 'Sphère' },
];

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
  const [wireframe, setWireframe] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const reducedMotion = useReducedMotion();
  const selected = model.parts.find((part) => part.id === selectedId) ?? null;
  const stats = modelStats(model);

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
      download(
        modelCode(canonical),
        `${canonical.name.toLowerCase().replaceAll(' ', '-')}.json`,
        'application/json',
      );
      setNotice('Modèle JSON exporté.');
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
            <Badge tone="ok">3D temps réel</Badge>
            <h1 className="mt-3 font-bold font-wide text-3xl">CAO 3D · Atelier de pièces</h1>
            <p className="mt-2 max-w-2xl text-ink-muted">
              Assemblez, transformez et exportez un modèle local. La vue est calculée par Three.js, sans
              génération automatique de géométrie.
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
            <span className="text-ink-muted text-xs tnum">{stats.vertices} sommets</span>
          </div>
          <ul className="mt-3 space-y-1">
            {model.parts.map((part) => (
              <li key={part.id}>
                <button
                  type="button"
                  aria-pressed={part.id === selectedId}
                  className="flex w-full items-center gap-3 rounded-md border border-transparent px-3 py-2 text-left hover:bg-elevated aria-pressed:border-line-strong aria-pressed:bg-elevated"
                  onClick={() => select(part.id)}
                >
                  <span
                    className="size-3 shrink-0 rounded-full border border-white/30"
                    style={{ backgroundColor: part.color }}
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm">{part.name}</span>
                    <span className="block text-ink-muted text-xs">{part.kind}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <section
          aria-label="Vue et outils du modèle"
          className="flex min-w-0 flex-col border-line border-b p-4 lg:border-r lg:border-b-0 xl:border-b-0"
        >
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={wireframe ? 'primary' : 'secondary'}
              aria-pressed={wireframe}
              onClick={() => setWireframe((value) => !value)}
            >
              Fil de fer
            </Button>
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
            <Suspense
              fallback={
                <p role="status" className="grid h-full min-h-80 place-items-center text-ink-muted text-sm">
                  Chargement de la vue 3D…
                </p>
              }
            >
              <CadViewer
                model={model}
                selectedId={selectedId}
                onSelect={select}
                wireframe={wireframe}
                autoRotate={autoRotate}
                reducedMotion={reducedMotion}
                resetKey={resetKey}
              />
            </Suspense>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-ink-muted text-sm" aria-live="polite">
              {notice ?? `${model.parts.length} pièces · modèle enregistré dans ce navigateur.`}
            </p>
            <Button size="sm" variant="ghost" onClick={() => guard(() => reset())}>
              Modèle de démonstration
            </Button>
          </div>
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
                Choisissez une pièce dans la bibliothèque ou cliquez sur la vue 3D.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
