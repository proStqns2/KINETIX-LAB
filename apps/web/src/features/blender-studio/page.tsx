import { Badge, Button, Segmented, Slider } from '@kinetix/ui';
import {
  Box,
  Circle,
  Copy,
  Cylinder,
  Download,
  Eraser,
  Layers,
  Magnet,
  Move,
  RotateCcw,
  RotateCw,
  Scale,
  Shrink,
  Trash2,
  Union,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { download } from '@/lib/download';
import { formatSI } from '@/lib/format';
import { Matrix4 } from 'three';
import { computeCadMetrics, toGltf, toObj, toStl } from '@/shared/cad/geometry';
import { loadKernel, type CadKernel, type SolidOperation } from '@/shared/cad/kernel';
import { MATERIAL_PRESETS, materialPreset } from '@/shared/cad/materials';
import type { CadPart, EditablePrimitiveKind } from '@/shared/cad/model';
import { useCad } from '@/shared/cad/store';
import { useReducedMotion } from '@/shared/use-reduced-motion';
import { BlenderViewer, type TransformMode } from './blender-viewer';
import './blender.css';

const ADD_TOOLS: { kind: EditablePrimitiveKind; label: string; icon: typeof Box }[] = [
  { kind: 'box', label: 'Cube', icon: Box },
  { kind: 'cylinder', label: 'Cylindre', icon: Cylinder },
  { kind: 'sphere', label: 'Sphère', icon: Circle },
];

const TRANSFORM_TOOLS: { mode: TransformMode; label: string; icon: typeof Move }[] = [
  { mode: 'translate', label: 'Déplacer', icon: Move },
  { mode: 'rotate', label: 'Pivoter', icon: RotateCw },
  { mode: 'scale', label: 'Échelon', icon: Scale },
];

export default function BlenderStudioPage() {
  const model = useCad((s) => s.model);
  const selectedId = useCad((s) => s.selectedId);
  const select = useCad((s) => s.select);
  const addPart = useCad((s) => s.addPart);
  const removePart = useCad((s) => s.removePart);
  const duplicatePart = useCad((s) => s.duplicatePart);
  const updatePart = useCad((s) => s.updatePart);
  const setModel = useCad((s) => s.setModel);
  const reset = useCad((s) => s.reset);
  const reducedMotion = useReducedMotion();

  const [mode, setMode] = useState<TransformMode>('translate');
  const [wireframe, setWireframe] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [snap, setSnap] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const metrics = useMemo(() => computeCadMetrics(model), [model]);
  const selected = model.parts.find((p) => p.id === selectedId) ?? null;

  const handleTransform = useCallback(
    (id: string, patch: { position: [number, number, number]; rotation: [number, number, number]; scale: [number, number, number] }) => {
      updatePart(id, patch);
    },
    [updatePart],
  );

  const exportModel = (format: 'stl' | 'obj' | 'gltf') => {
    const stem = model.name.replace(/[^A-Za-z0-9_-]+/g, '-') || 'modele-3d';
    const content = format === 'stl' ? toStl(model) : format === 'obj' ? toObj(model) : toGltf(model);
    const mime = format === 'gltf' ? 'model/gltf+json' : format === 'stl' ? 'model/stl' : 'text/plain';
    download(content, `${stem}.${format}`, mime);
  };

  // Opération booléenne réelle via le noyau CSG manifold : union / difference / intersection
  // sur tous les objets visibles, fusionnés en un solide unique.
  const runBoolean = useCallback(
    async (op: SolidOperation) => {
      const targets = model.parts.filter((p) => p.visible !== false && p.suppressed !== true);
      if (targets.length < 2) {
        setError('Une opération booléenne nécessite au moins deux objets visibles.');
        return;
      }
      setBusy(true);
      setError(null);
      try {
        const kernel = await loadKernel();
        try {
          const handles = targets.map((part) => solidHandleFor(kernel, part));
          const result = kernel.combine(op, handles);
          const mesh = kernel.toMesh(result);
          const material = materialPreset(undefined);
          const merged: CadPart = {
            id: `boolean-${Date.now().toString(36)}`,
            name: `Solide ${op}`,
            kind: 'mesh',
            position: [0, 0, 0],
            rotation: [0, 0, 0],
            scale: [1, 1, 1],
            color: targets[0]?.color ?? '#38bdf8',
            mesh: { positions: Array.from(mesh.positions), indices: Array.from(mesh.indices) },
            materialId: material.id,
            densityKgM3: material.densityKgM3,
            roughness: material.roughness,
            metalness: material.metalness,
            visible: true,
            suppressed: false,
            explode: 0,
          };
          setModel({ name: model.name, parts: [merged] });
          select(merged.id);
        } finally {
          kernel.release();
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'L’opération booléenne a échoué.');
      } finally {
        setBusy(false);
      }
    },
    [model, setModel, select],
  );

  return (
    <div className="blender-studio relative flex min-h-[calc(100dvh-3.5rem)] flex-col">
      <PageHeader
        onReset={reset}
        onExport={exportModel}
        busy={busy}
      />
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[15rem_minmax(0,1fr)_16rem]">
        {/* Outliner : liste des objets */}
        <aside className="blender-panel border-line overflow-y-auto border-b bg-sunken/40 lg:border-b-0 lg:border-r">
          <Outliner
            parts={model.parts}
            selectedId={selectedId}
            onSelect={select}
            onToggleVisible={(id) => {
              const part = model.parts.find((p) => p.id === id);
              if (part) updatePart(id, { visible: part.visible === false });
            }}
            onRename={(id, name) => updatePart(id, { name })}
            onDelete={(id) => removePart(id)}
          />
        </aside>

        {/* Vue 3D + barre d'outils de transformation */}
        <main className="flex min-h-0 flex-col">
          <Toolbar
            onAdd={addPart}
            mode={mode}
            onMode={setMode}
            wireframe={wireframe}
            onWireframe={setWireframe}
            showGrid={showGrid}
            onShowGrid={setShowGrid}
            autoRotate={autoRotate}
            onAutoRotate={setAutoRotate}
            snap={snap}
            onSnap={setSnap}
            selectedId={selectedId}
            onDuplicate={() => selectedId && duplicatePart(selectedId)}
            onDelete={() => selectedId && removePart(selectedId)}
            onBoolean={runBoolean}
            busy={busy}
          />
          <div className="relative min-h-[32rem] flex-1 p-3">
            <BlenderViewer
              model={model}
              selectedId={selectedId}
              onSelect={select}
              onTransform={handleTransform}
              mode={mode}
              wireframe={wireframe}
              autoRotate={autoRotate}
              reducedMotion={reducedMotion}
              resetKey={0}
              showGrid={showGrid}
              snap={snap}
            />
          </div>
          {error && (
            <p role="alert" className="border-line border-t border-danger/40 bg-danger/10 px-4 py-2 text-sm text-danger">
              {error}
            </p>
          )}
        </main>

        {/* Inspecteur : propriétés de l'objet sélectionné + matériaux + stats */}
        <aside className="blender-panel border-line overflow-y-auto border-b bg-sunken/40 lg:border-b-0 lg:border-l">
          <Inspector
            part={selected}
            onUpdate={updatePart}
            metrics={metrics}
            modelName={model.name}
            partsCount={model.parts.length}
          />
        </aside>
      </div>
    </div>
  );
}

function PageHeader({
  onReset,
  onExport,
  busy,
}: {
  onReset: () => void;
  onExport: (format: 'stl' | 'obj' | 'gltf') => void;
  busy: boolean;
}) {
  return (
    <header className="border-line flex flex-wrap items-center gap-3 border-b bg-sunken/85 px-4 py-3 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-2">
        <Badge tone="accent">Blender Studio</Badge>
        <span className="font-bold font-wide text-lg">KINETIX CAO 3D</span>
      </div>
      <p className="text-ink-muted text-xs">
        Modélisation 3D fonctionnelle : primitives, gizmos, booléens CSG et exports — tout dans une page.
      </p>
      <div className="ml-auto flex flex-wrap items-center gap-2">
        <Button size="sm" variant="ghost" onClick={onReset}>
          <RotateCcw size={14} aria-hidden="true" /> Nouvelle scène
        </Button>
        <Button size="sm" variant="ghost" onClick={() => onExport('stl')} disabled={busy}>
          <Download size={14} aria-hidden="true" /> STL
        </Button>
        <Button size="sm" variant="ghost" onClick={() => onExport('obj')} disabled={busy}>
          <Download size={14} aria-hidden="true" /> OBJ
        </Button>
        <Button size="sm" variant="ghost" onClick={() => onExport('gltf')} disabled={busy}>
          <Download size={14} aria-hidden="true" /> glTF
        </Button>
      </div>
    </header>
  );
}

function Toolbar({
  onAdd,
  mode,
  onMode,
  wireframe,
  onWireframe,
  showGrid,
  onShowGrid,
  autoRotate,
  onAutoRotate,
  snap,
  onSnap,
  selectedId,
  onDuplicate,
  onDelete,
  onBoolean,
  busy,
}: {
  onAdd: (kind: EditablePrimitiveKind) => void;
  mode: TransformMode;
  onMode: (m: TransformMode) => void;
  wireframe: boolean;
  onWireframe: (v: boolean) => void;
  showGrid: boolean;
  onShowGrid: (v: boolean) => void;
  autoRotate: boolean;
  onAutoRotate: (v: boolean) => void;
  snap: number;
  onSnap: (n: number) => void;
  selectedId: string | null;
  onDuplicate: () => void;
  onDelete: () => void;
  onBoolean: (op: SolidOperation) => void;
  busy: boolean;
}) {
  return (
    <div className="border-line flex flex-wrap items-center gap-2 border-b bg-sunken/60 px-4 py-2">
      <div className="flex items-center gap-1">
        {ADD_TOOLS.map((tool) => (
          <ToolButton key={tool.kind} label={tool.label} onClick={() => onAdd(tool.kind)}>
            <tool.icon size={15} aria-hidden="true" />
          </ToolButton>
        ))}
      </div>
      <span className="mx-1 h-6 w-px bg-line" aria-hidden="true" />
      <Segmented
        label="Mode de transformation"
        value={mode}
        options={TRANSFORM_TOOLS.map((t) => ({ value: t.mode, label: t.label }))}
        onChange={onMode}
      />
      <span className="mx-1 h-6 w-px bg-line" aria-hidden="true" />
      <ToolButton label="Dupliquer" onClick={onDuplicate} disabled={!selectedId}>
        <Copy size={15} aria-hidden="true" />
      </ToolButton>
      <ToolButton label="Supprimer" onClick={onDelete} disabled={!selectedId} tone="danger">
        <Trash2 size={15} aria-hidden="true" />
      </ToolButton>
      <span className="mx-1 h-6 w-px bg-line" aria-hidden="true" />
      <ToolButton label="Union" onClick={() => onBoolean('union')} disabled={busy}>
        <Union size={15} aria-hidden="true" />
      </ToolButton>
      <ToolButton label="Différence" onClick={() => onBoolean('difference')} disabled={busy}>
        <Eraser size={15} aria-hidden="true" />
      </ToolButton>
      <ToolButton label="Intersection" onClick={() => onBoolean('intersection')} disabled={busy}>
        <Shrink size={15} aria-hidden="true" />
      </ToolButton>
      <span className="mx-1 h-6 w-px bg-line" aria-hidden="true" />
      <ToolButton label="Maillage" active={wireframe} onClick={() => onWireframe(!wireframe)}>
        <Layers size={15} aria-hidden="true" />
      </ToolButton>
      <ToolButton label="Grille" active={showGrid} onClick={() => onShowGrid(!showGrid)}>
        <Magnet size={15} aria-hidden="true" />
      </ToolButton>
      <ToolButton label="Rotation auto" active={autoRotate} onClick={() => onAutoRotate(!autoRotate)}>
        <RotateCcw size={15} aria-hidden="true" />
      </ToolButton>
      <label className="flex items-center gap-1 text-ink-muted text-xs">
        <Magnet size={13} aria-hidden="true" />
        Accrochage
        <input
          type="range"
          min={0.1}
          max={5}
          step={0.1}
          value={snap}
          onChange={(e) => onSnap(Number(e.target.value))}
          className="blender-range"
          aria-label="Étape d'accrochage"
        />
        <span className="font-mono text-ink-faint">{formatSI(snap, 1)}</span>
      </label>
    </div>
  );
}

function ToolButton({
  label,
  icon,
  onClick,
  active,
  disabled,
  tone = 'default',
}: {
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  tone?: 'default' | 'danger';
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      title={label}
      className={`flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs transition-colors disabled:opacity-40 ${
        active
          ? 'border-accent bg-accent/20 text-accent-ink'
          : tone === 'danger'
            ? 'border-line-strong bg-sunken text-ink-muted hover:border-danger/50 hover:text-danger'
            : 'border-line-strong bg-sunken text-ink-muted hover:bg-elevated hover:text-ink'
      }`}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

function Outliner({
  parts,
  selectedId,
  onSelect,
  onToggleVisible,
  onRename,
  onDelete,
}: {
  parts: CadPart[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onToggleVisible: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <section aria-label="Outliner" className="border-line border-b p-3">
      <h2 className="mb-2 font-semibold text-sm uppercase tracking-wide">Scène</h2>
      <ul className="flex flex-col gap-0.5">
        {parts.map((part) => (
          <li key={part.id}>
            <div
              className={`group flex items-center gap-1.5 rounded-md px-2 py-1.5 transition-colors ${
                selectedId === part.id ? 'bg-elevated' : 'hover:bg-elevated/60'
              } ${part.visible === false ? 'opacity-40' : ''}`}
            >
              <button
                type="button"
                onClick={() => onSelect(part.id)}
                className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm"
              >
                <Layers size={13} className="shrink-0 text-ink-faint" aria-hidden="true" />
                <input
                  value={part.name}
                  onChange={(e) => onRename(part.id, e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  className="min-w-0 flex-1 bg-transparent font-medium text-ink outline-none focus:rounded focus:bg-sunken"
                  aria-label="Renommer l'objet"
                />
                <span className="font-mono text-[0.65rem] text-ink-faint">{part.kind}</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleVisible(part.id)}
                className="rounded p-1 text-ink-faint transition-colors hover:bg-sunken hover:text-ink"
                title={part.visible === false ? 'Réveiller' : 'Masquer'}
                aria-label={part.visible === false ? "Réveiller l'objet" : "Masquer l'objet"}
              >
                {part.visible === false ? <EyeOff /> : <Eye />}
              </button>
              <button
                type="button"
                onClick={() => onDelete(part.id)}
                className="rounded p-1 text-ink-faint transition-colors hover:bg-sunken hover:text-danger"
                title="Supprimer"
                aria-label="Supprimer l'objet"
              >
                <Trash2 size={13} />
              </button>
            </div>
          </li>
        ))}
        {parts.length === 0 && (
          <li className="px-2 py-4 text-center text-ink-muted text-xs">
            Aucun objet. Ajoutez un Cube, un Cylindre ou une Sphère.
          </li>
        )}
      </ul>
    </section>
  );
}

function Eye() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
function EyeOff() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
      <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
      <line x1="2" y1="2" x2="22" y2="22" />
    </svg>
  );
}

function Inspector({
  part,
  onUpdate,
  metrics,
  modelName,
  partsCount,
}: {
  part: CadPart | null;
  onUpdate: (id: string, patch: Partial<CadPart>) => void;
  metrics: ReturnType<typeof computeCadMetrics>;
  modelName: string;
  partsCount: number;
}) {
  return (
    <>
      <section aria-labelledby="inspector-title" className="border-line border-b p-4">
        <h2 id="inspector-title" className="font-semibold text-sm uppercase tracking-wide">
          Propriétés
        </h2>
        {part ? (
          <div className="mt-3 flex flex-col gap-3">
            <div className="rounded-md border border-line bg-sunken/40 p-2">
              <p className="font-medium text-sm">{part.name}</p>
              <p className="font-mono text-xs text-ink-faint">
                {part.kind} · {part.mesh ? `CSG ${part.mesh.indices.length / 3} triangles` : 'primitive'}
              </p>
            </div>
            <VectorGroup
              label="Position"
              values={part.position}
              min={-50}
              max={50}
              step={0.1}
              onChange={(axis, value) => {
                const position = [...part.position] as [number, number, number];
                position[axis] = value;
                onUpdate(part.id, { position });
              }}
            />
            <VectorGroup
              label="Rotation (°)"
              values={part.rotation.map((r) => (r * 180) / Math.PI)}
              min={-180}
              max={180}
              step={1}
              onChange={(axis, value) => {
                const rotation = [...part.rotation] as [number, number, number];
                rotation[axis] = (value * Math.PI) / 180;
                onUpdate(part.id, { rotation });
              }}
            />
            <VectorGroup
              label="Échelle"
              values={part.scale}
              min={0.1}
              max={5}
              step={0.1}
              onChange={(axis, value) => {
                const scale = [...part.scale] as [number, number, number];
                scale[axis] = value;
                onUpdate(part.id, { scale });
              }}
            />
            <ColorField
              label="Couleur"
              value={part.color}
              onChange={(color) => onUpdate(part.id, { color })}
            />
          </div>
        ) : (
          <p className="mt-3 text-ink-muted text-xs">
            Sélectionnez un objet dans la vue ou l'outliner pour éditer ses propriétés.
          </p>
        )}
      </section>

      <section aria-labelledby="material-title" className="border-line border-b p-4">
        <h2 id="material-title" className="font-semibold text-sm uppercase tracking-wide">
          Matériaux
        </h2>
        {part && (
          <div className="mt-3 flex flex-col gap-2">
            {MATERIAL_PRESETS.map((preset) => {
              const active = part.materialId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    onUpdate(part.id, {
                      materialId: preset.id,
                      color: preset.color,
                      densityKgM3: preset.densityKgM3,
                      roughness: preset.roughness,
                      metalness: preset.metalness,
                    })
                  }
                  className={`flex items-center gap-2 rounded-md border px-2 py-1.5 text-left text-xs transition-colors ${
                    active ? 'border-accent bg-accent/15' : 'border-line bg-sunken/40 hover:bg-elevated'
                  }`}
                >
                  <span
                    className="size-3 shrink-0 rounded-full border border-line-strong"
                    style={{ backgroundColor: preset.color }}
                    aria-hidden="true"
                  />
                  <span className="flex-1">{preset.label}</span>
                  <span className="font-mono text-ink-faint">{preset.densityKgM3} kg/m³</span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <section aria-labelledby="stats-title" className="p-4">
        <h2 id="stats-title" className="font-semibold text-sm uppercase tracking-wide">
          Statistiques
        </h2>
        <dl className="mt-3 flex flex-col gap-2 text-sm">
          <Stat label="Modèle" value={modelName} />
          <Stat label="Objets" value={String(partsCount)} />
          <Stat label="Triangles" value={formatSI(metrics.triangles, 0)} />
          <Stat label="Volume" value={`${formatSI(metrics.volumeMm3, 0)} mm³`} />
          <Stat label="Masse" value={`${formatSI(metrics.massKg, 3)} kg`} />
          <Stat label="Surface" value={`${formatSI(metrics.surfaceAreaMm2, 0)} mm²`} />
        </dl>
      </section>
    </>
  );
}

function VectorGroup({
  label,
  values,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  values: [number, number, number];
  min: number;
  max: number;
  step: number;
  onChange: (axis: 0 | 1 | 2, value: number) => void;
}) {
  const axes: { key: 0 | 1 | 2; label: string }[] = [
    { key: 0, label: 'X' },
    { key: 1, label: 'Y' },
    { key: 2, label: 'Z' },
  ];
  return (
    <div className="flex flex-col gap-2">
      <p className="text-ink-muted text-xs">{label}</p>
      {axes.map((axis) => (
        <Slider
          key={axis.key}
          id={`${label}-${axis.label}`}
          label={axis.label}
          min={min}
          max={max}
          step={step}
          value={values[axis.key]}
          valueText={formatSI(values[axis.key], step < 1 ? 2 : 0)}
          onChange={(value) => onChange(axis.key, value)}
        />
      ))}
    </div>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-ink-muted text-xs">{label}</p>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="size-8 cursor-pointer rounded border border-line-strong bg-transparent"
          aria-label={label}
        />
        <input
          type="text"
          value={value}
          onChange={(e) => {
            const v = e.target.value;
            if (/^#[0-9A-Fa-f]{6}$/.test(v)) onChange(v);
          }}
          className="w-full rounded border border-line bg-sunken px-2 py-1 font-mono text-xs text-ink outline-none focus:border-accent"
          aria-label={`Couleur ${label}`}
        />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="font-mono tnum">{value}</dd>
    </div>
  );
}

/** Le cylindre du noyau est aligné sur Z ; la géométrie CAO de l'app est alignée sur Y. */
const CYLINDER_AXIS_FIX = new Matrix4().makeRotationX(-Math.PI / 2);

/** Construit un handle CSG pour une pièce (primitive), aligné sur l'axe Y. */
function solidHandleFor(kernel: CadKernel, part: CadPart): number {
  const dimensions = part.dimensions;
  let handle: number;
  if (part.kind === 'cylinder') {
    handle = kernel.cylinder({
      height: dimensions?.height ?? 1,
      radiusBottom: dimensions?.radius ?? 0.5,
      radiusTop: dimensions?.radius ?? 0.5,
      segments: 48,
      center: true,
    });
    handle = kernel.transform(handle, CYLINDER_AXIS_FIX.elements);
  } else if (part.kind === 'sphere') {
    handle = kernel.sphere(dimensions?.radius ?? 0.5, 32);
  } else {
    handle = kernel.cube([dimensions?.width ?? 1, dimensions?.height ?? 1, dimensions?.depth ?? 1], true);
  }
  return handle;
}
