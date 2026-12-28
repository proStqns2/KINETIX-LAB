import { Badge, Button, Slider } from '@kinetix/ui';
import { Box, Circle, Copy, Cylinder, Download, Layers, RotateCcw, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { download } from '@/lib/download';
import { formatSI } from '@/lib/format';
import { MEDIA } from '@/lib/media';
import { toGltf, toObj, toStl } from '@/shared/cad/geometry';
import { type EditablePrimitiveKind, modelStats } from '@/shared/cad/model';
import { useCad } from '@/shared/cad/store';
import { CadViewport } from '@/shared/cad/viewport';
import { RoverkitSection, RoverkitShell } from '@/shared/roverkit/shell';
import { useReducedMotion } from '@/shared/use-reduced-motion';

const TOOLBAR: { kind: EditablePrimitiveKind; label: string; icon: typeof Box }[] = [
  { kind: 'box', label: 'Cube', icon: Box },
  { kind: 'cylinder', label: 'Cylindre', icon: Cylinder },
  { kind: 'sphere', label: 'Sphère', icon: Circle },
];

export default function ModelingStudioPage() {
  const model = useCad((s) => s.model);
  const selectedId = useCad((s) => s.selectedId);
  const select = useCad((s) => s.select);
  const addPart = useCad((s) => s.addPart);
  const removePart = useCad((s) => s.removePart);
  const duplicatePart = useCad((s) => s.duplicatePart);
  const updatePart = useCad((s) => s.updatePart);
  const reset = useCad((s) => s.reset);
  const reducedMotion = useReducedMotion();
  const [autoRotate, setAutoRotate] = useState(true);

  const stats = useMemo(() => modelStats(model), [model]);
  const selected = model.parts.find((p) => p.id === selectedId) ?? null;

  const exportModel = (format: 'stl' | 'obj' | 'gltf') => {
    const stem = model.name.replace(/[^A-Za-z0-9_-]+/g, '-') || 'modele-3d';
    const content = format === 'stl' ? toStl(model) : format === 'obj' ? toObj(model) : toGltf(model);
    const mime = format === 'gltf' ? 'model/gltf+json' : format === 'stl' ? 'model/stl' : 'text/plain';
    download(content, `${stem}.${format}`, mime);
  };

  return (
    <RoverkitShell
      title="Modeling"
      subtitle="Atelier de modélisation 3D : ajoutez, dupliquez, déplacez et modifiez des pièces dans une scène calculée, puis exportez en STL, OBJ ou glTF."
      badge={{ label: 'Atelier CAO réel', tone: 'ok' }}
      background={MEDIA.workflowBackground}
      left={
        <>
          <RoverkitSection id="tools" title="Outils" description="Ajoutez une primitive">
            <div className="flex flex-col gap-1">
              {TOOLBAR.map((t) => (
                <button
                  key={t.kind}
                  type="button"
                  onClick={() => addPart(t.kind)}
                  className="flex items-center gap-2 rounded-md px-2 py-2 text-left text-sm transition-colors hover:bg-elevated"
                >
                  <t.icon size={16} className="shrink-0 text-accent-ink" aria-hidden="true" />
                  {t.label}
                </button>
              ))}
            </div>
            <div className="mt-3 border-t border-line pt-3">
              <Button size="sm" variant="ghost" className="w-full" onClick={reset}>
                <RotateCcw size={14} aria-hidden="true" /> Réinitialiser le modèle
              </Button>
            </div>
          </RoverkitSection>
          <RoverkitSection
            id="parts"
            title="Pièces"
            description={`${model.parts.length} pièces`}
            count={model.parts.length}
          >
            <ul className="flex flex-col gap-0.5">
              {model.parts.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => select(p.id)}
                    className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-elevated ${
                      selectedId === p.id ? 'bg-elevated font-medium' : 'text-ink-muted'
                    }`}
                  >
                    <Layers size={14} className="shrink-0 text-ink-faint" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate">{p.name}</span>
                    <span className="font-mono text-xs text-ink-faint">{p.kind}</span>
                  </button>
                </li>
              ))}
            </ul>
          </RoverkitSection>
        </>
      }
      center={
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="border-line flex flex-wrap items-center gap-3 border-b bg-sunken/60 px-4 py-3">
            <Badge tone="neutral">
              {stats.parts} pièces · {formatSI(stats.vertices, 0)} sommets
            </Badge>
            <Button size="sm" variant="ghost" onClick={() => setAutoRotate((v) => !v)}>
              Rotation auto
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => selectedId && duplicatePart(selectedId)}
              disabled={!selectedId}
            >
              <Copy size={15} aria-hidden="true" /> Dupliquer
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => selectedId && removePart(selectedId)}
              disabled={!selectedId}
            >
              <Trash2 size={15} aria-hidden="true" /> Supprimer
            </Button>
            <span className="ml-auto font-mono text-xs text-ink-faint">
              Glissez pour orbiter · molette pour zoomer
            </span>
          </div>
          <div className="relative min-h-[30rem] flex-1">
            <CadViewport
              model={model}
              selectedId={selectedId}
              onSelect={select}
              wireframe={false}
              exploded={false}
              autoRotate={autoRotate}
              reducedMotion={reducedMotion}
              resetKey={0}
              showGrid
            />
          </div>
          <div className="border-line flex flex-wrap gap-2 border-t p-4">
            <Button size="sm" variant="ghost" onClick={() => exportModel('stl')}>
              <Download size={15} aria-hidden="true" /> STL
            </Button>
            <Button size="sm" variant="ghost" onClick={() => exportModel('obj')}>
              <Download size={15} aria-hidden="true" /> OBJ
            </Button>
            <Button size="sm" variant="ghost" onClick={() => exportModel('gltf')}>
              <Download size={15} aria-hidden="true" /> glTF
            </Button>
          </div>
        </div>
      }
      right={
        <>
          <RoverkitSection id="inspector" title="Inspecteur" description="Pièce sélectionnée">
            {selected ? (
              <div className="flex flex-col gap-3">
                <div className="rounded-md border border-line bg-sunken/40 p-2">
                  <p className="font-medium text-sm">{selected.name}</p>
                  <p className="font-mono text-xs text-ink-faint">
                    {selected.kind} · visible {selected.visible !== false ? 'oui' : 'non'}
                  </p>
                </div>
                <Slider
                  id="px"
                  label="Position X"
                  min={-50}
                  max={50}
                  step={0.1}
                  value={selected.position[0]}
                  valueText={formatSI(selected.position[0], 1)}
                  onChange={(v) =>
                    updatePart(selected.id, { position: [v, selected.position[1], selected.position[2]] })
                  }
                />
                <Slider
                  id="py"
                  label="Position Y"
                  min={-50}
                  max={50}
                  step={0.1}
                  value={selected.position[1]}
                  valueText={formatSI(selected.position[1], 1)}
                  onChange={(v) =>
                    updatePart(selected.id, { position: [selected.position[0], v, selected.position[2]] })
                  }
                />
                <Slider
                  id="pz"
                  label="Position Z"
                  min={-50}
                  max={50}
                  step={0.1}
                  value={selected.position[2]}
                  valueText={formatSI(selected.position[2], 1)}
                  onChange={(v) =>
                    updatePart(selected.id, { position: [selected.position[0], selected.position[1], v] })
                  }
                />
                <Slider
                  id="sx"
                  label="Échelle X"
                  min={0.1}
                  max={5}
                  step={0.1}
                  value={selected.scale[0]}
                  valueText={formatSI(selected.scale[0], 1)}
                  onChange={(v) =>
                    updatePart(selected.id, { scale: [v, selected.scale[1], selected.scale[2]] })
                  }
                />
                <Slider
                  id="sy"
                  label="Échelle Y"
                  min={0.1}
                  max={5}
                  step={0.1}
                  value={selected.scale[1]}
                  valueText={formatSI(selected.scale[1], 1)}
                  onChange={(v) =>
                    updatePart(selected.id, { scale: [selected.scale[0], v, selected.scale[2]] })
                  }
                />
                <Slider
                  id="sz"
                  label="Échelle Z"
                  min={0.1}
                  max={5}
                  step={0.1}
                  value={selected.scale[2]}
                  valueText={formatSI(selected.scale[2], 1)}
                  onChange={(v) =>
                    updatePart(selected.id, { scale: [selected.scale[0], selected.scale[1], v] })
                  }
                />
              </div>
            ) : (
              <p className="text-ink-muted text-xs">Sélectionnez une pièce pour éditer ses propriétés.</p>
            )}
          </RoverkitSection>
          <RoverkitSection id="stats" title="Statistiques" description="Calculées">
            <dl className="flex flex-col gap-2 text-sm">
              <Spec label="Pièces" value={String(model.parts.length)} />
              <Spec label="Sommets" value={formatSI(stats.vertices, 0)} />
              <Spec label="Nom" value={model.name} />
              <Spec label="Formats" value="STL · OBJ · glTF" />
            </dl>
          </RoverkitSection>
        </>
      }
    />
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="font-mono tnum">{value}</dd>
    </div>
  );
}
