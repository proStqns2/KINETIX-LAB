import { Badge, Button } from '@kinetix/ui';
import { Box, Circle, Cylinder, Download, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { download } from '@/lib/download';
import { formatSI } from '@/lib/format';
import { MEDIA } from '@/lib/media';
import { toGltf, toObj, toStl } from '@/shared/cad/geometry';
import { type CadModel, createPart, type EditablePrimitiveKind, modelStats } from '@/shared/cad/model';
import { useCad } from '@/shared/cad/store';
import { CadViewport } from '@/shared/cad/viewport';
import { RoverkitSection, RoverkitShell } from '@/shared/roverkit/shell';
import { useReducedMotion } from '@/shared/use-reduced-motion';

const PART_LIBRARY: { kind: EditablePrimitiveKind; label: string; icon: typeof Box; detail: string }[] = [
  { kind: 'box', label: 'Cube', icon: Box, detail: 'Parallélépipède rectangle' },
  { kind: 'cylinder', label: 'Cylindre', icon: Cylinder, detail: 'Cylindre droit' },
  { kind: 'sphere', label: 'Sphère', icon: Circle, detail: 'Sphère de rayon R' },
];

const TUTORIALS = [
  {
    n: 1,
    title: 'Ajouter une primitive',
    detail: 'Choisissez Cube, Cylindre ou Sphère dans la bibliothèque.',
  },
  { n: 2, title: 'Composer une scène', detail: 'Ajoutez plusieurs pièces et déplacez-les.' },
  { n: 3, title: 'Visualiser en 3D', detail: 'Orbitez, zoomez et inspectez le modèle calculé.' },
  { n: 4, title: 'Exporter', detail: 'Téléchargez STL, OBJ ou glTF pour la CAO ou l’impression.' },
];

export default function Learn3dModelingPage() {
  const model = useCad((s) => s.model);
  const setModel = useCad((s) => s.setModel);
  const select = useCad((s) => s.select);
  const selectedId = useCad((s) => s.selectedId);
  const reducedMotion = useReducedMotion();
  const [autoRotate, setAutoRotate] = useState(true);

  const stats = useMemo(() => modelStats(model), [model]);

  const addPart = (kind: EditablePrimitiveKind) => {
    setModel({
      name: model.name,
      parts: [...model.parts, createPart(kind, model.parts)],
    });
  };

  const removeSelected = () => {
    if (!selectedId) return;
    setModel({ name: model.name, parts: model.parts.filter((p) => p.id !== selectedId) });
    select(null);
  };

  const exportModel = (format: 'stl' | 'obj' | 'gltf') => {
    const stem = model.name.replace(/[^A-Za-z0-9_-]+/g, '-') || 'modele-3d';
    const content = format === 'stl' ? toStl(model) : format === 'obj' ? toObj(model) : toGltf(model);
    const mime = format === 'gltf' ? 'model/gltf+json' : format === 'stl' ? 'model/stl' : 'text/plain';
    download(content, `${stem}.${format}`, mime);
  };

  return (
    <RoverkitShell
      title="Learn 3D Modeling"
      subtitle="Apprenez la modélisation 3D par primitives : ajoutez des pièces, composez une scène, visualisez le modèle calculé et exportez en STL, OBJ ou glTF."
      badge={{ label: 'Moteur CAO réel · exports calculés', tone: 'ok' }}
      background={MEDIA.workflowBackground}
      left={
        <>
          <RoverkitSection id="library" title="Bibliothèque de parts" description="Ajoutez une primitive">
            <ul className="flex flex-col gap-1">
              {PART_LIBRARY.map((p) => (
                <li key={p.kind}>
                  <button
                    type="button"
                    onClick={() => addPart(p.kind)}
                    className="flex w-full items-start gap-2 rounded-md px-2 py-2 text-left text-sm transition-colors hover:bg-elevated"
                  >
                    <p.icon size={16} className="mt-0.5 shrink-0 text-accent-ink" aria-hidden="true" />
                    <span>
                      <span className="block">{p.label}</span>
                      <span className="block text-ink-faint text-xs">{p.detail}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </RoverkitSection>
          <RoverkitSection id="tutorials" title="Cours" description="Apprendre par l'action">
            <ol className="flex flex-col gap-2">
              {TUTORIALS.map((t) => (
                <li key={t.n} className="flex gap-2 text-sm">
                  <span className="font-mono text-ink-faint">{String(t.n).padStart(2, '0')}</span>
                  <span>
                    <span className="block text-ink">{t.title}</span>
                    <span className="block text-ink-muted text-xs">{t.detail}</span>
                  </span>
                </li>
              ))}
            </ol>
          </RoverkitSection>
        </>
      }
      center={
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="border-line flex flex-wrap items-center gap-3 border-b bg-sunken/60 px-4 py-3">
            <Badge tone="neutral">{stats.parts} pièces</Badge>
            <Button size="sm" variant="ghost" onClick={() => setAutoRotate((v) => !v)}>
              Rotation auto
            </Button>
            <Button size="sm" variant="ghost" onClick={removeSelected} disabled={!selectedId}>
              <Trash2 size={15} aria-hidden="true" /> Supprimer la pièce
            </Button>
            <span className="ml-auto font-mono text-xs text-ink-faint">
              Glissez pour orbiter · molette pour zoomer
            </span>
          </div>
          <div className="relative min-h-[28rem] flex-1">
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
          <div className="grid grid-cols-2 gap-3 border-t p-4 sm:grid-cols-4">
            <Metric label="Pièces" value={String(stats.parts)} />
            <Metric label="Sommets" value={formatSI(stats.vertices, 0)} />
            <Metric label="Primitives" value={String(PART_LIBRARY.length)} />
            <Metric label="Exports" value="3 formats" />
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
          <RoverkitSection id="parts" title="Pièces de la scène" description="Sélectionnez pour supprimer">
            <ul className="flex flex-col gap-0.5">
              {model.parts.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => select(p.id)}
                    className={`w-full rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-elevated ${
                      selectedId === p.id ? 'bg-elevated font-medium' : 'text-ink-muted'
                    }`}
                  >
                    <span className="block text-ink">{p.name}</span>
                    <span className="block font-mono text-xs text-ink-faint">
                      {p.kind} · [{p.position.map((v) => formatSI(v, 1)).join(', ')}]
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </RoverkitSection>
          <RoverkitSection id="stats" title="Statistiques" description="Calculées">
            <dl className="flex flex-col gap-2 text-sm">
              <Spec label="Nom" value={model.name} />
              <Spec label="Pièces" value={String(model.parts.length)} />
              <Spec label="Sommets" value={formatSI(stats.vertices, 0)} />
              <Spec label="Formats" value="STL · OBJ · glTF" />
            </dl>
          </RoverkitSection>
          <RoverkitSection id="guide" title="Guide rapide" description="Pour débuter">
            <p className="text-ink-muted text-xs">
              Chaque pièce ajoutée est une primitive calculée. La vue 3D est rendue avec le noyau CAO réel ;
              les exports sont générés à partir du modèle actuel.
            </p>
          </RoverkitSection>
        </>
      }
    />
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-line bg-sunken p-2">
      <dt className="text-ink-muted text-xs">{label}</dt>
      <dd className="mt-0.5 font-mono text-sm tnum">{value}</dd>
    </div>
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

// Réexport pour garder le type utilisé (CadModel est importé pour le typage).
export type { CadModel };
