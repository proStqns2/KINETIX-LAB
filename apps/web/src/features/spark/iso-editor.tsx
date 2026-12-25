import {
  JOINTS,
  type JointType,
  type MechanismDef,
  type Params,
  type Vec3,
} from '@kinetix/domain-kinematics';
import { Badge, Button } from '@kinetix/ui';
import { useEffect, useMemo, useState } from 'react';
import type { JointOverrides } from './editor-model';
import { filterIsoCatalog, ISO_FILTERS, type IsoCatalogEntry } from './iso-catalog';

interface IsoEditorProps {
  def: MechanismDef;
  params: Params;
  overrides: JointOverrides;
  onOverrides: (overrides: JointOverrides) => void;
  onOpenMechanism: (id: string) => void;
  onNotice: (text: string, tone?: 'ok' | 'danger') => void;
}

function Glyph({ entry }: { entry: IsoCatalogEntry }) {
  const type = entry.jointType ?? entry.id;
  return (
    <svg viewBox="-20 -16 40 32" className="size-10 shrink-0" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {type === 'pivot' && (
          <>
            <circle r="7" />
            <circle r="2" fill="currentColor" />
          </>
        )}
        {type === 'glissiere' && (
          <>
            <rect x="-12" y="-6" width="24" height="12" />
            <path d="M-17 0H17" />
          </>
        )}
        {type === 'helicoidale' && (
          <>
            <rect x="-11" y="-6" width="22" height="12" />
            <path d="M-9-6L-4 6M-2-6L3 6M5-6L10 6" />
          </>
        )}
        {type === 'rotule' || type === 'spherique-doigt' ? (
          <>
            <circle r="8" />
            <path d="M-10-8A13 13 0 0 0 10-8" />
          </>
        ) : null}
        {['appui-plan', 'lineaire-annulaire', 'lineaire-rectiligne', 'ponctuelle', 'encastrement'].includes(
          type,
        ) && (
          <>
            <path d="M-13-5H13M-13 5H13M0-12V12" />
            <circle r="3" />
          </>
        )}
        {['engrenage', 'courroie-poulie', 'chaine-pignon', 'came-galet', 'cremaillere', 'cardan'].includes(
          type,
        ) && (
          <>
            <circle cx="-7" r="6" />
            <circle cx="8" r="5" />
            <path d="M-7-6L8-5M-7 6L8 5" strokeDasharray="3 2" />
          </>
        )}
        {['ressort', 'amortisseur', 'verin'].includes(type) && (
          <>
            <path d="M-16 0H-10L-6-7L0 7L6-7L10 0H16" />
            <path d="M-10-9V9M10-9V9" />
          </>
        )}
      </g>
    </svg>
  );
}

export function IsoEditor({
  def,
  params,
  overrides,
  onOverrides,
  onOpenMechanism,
  onNotice,
}: IsoEditorProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mode, setMode] = useState<'deplacer' | 'relier' | 'aimant' | 'chainer'>('deplacer');
  const state = useMemo(() => def.at(params, def.driver(params).min), [def, params]);
  const joints = state.joints;
  const selected = joints.find((joint) => joint.id === selectedId) ?? joints[0] ?? null;
  useEffect(() => {
    if (!selectedId && joints[0]) setSelectedId(joints[0].id);
    if (selectedId && !joints.some((joint) => joint.id === selectedId)) setSelectedId(joints[0]?.id ?? null);
  }, [joints, selectedId]);
  const entries = filterIsoCatalog(query, filter);

  const update = (patch: { type?: JointType; point?: Vec3; axis?: Vec3 }) => {
    if (!selected) return;
    onOverrides({ ...overrides, [selected.id]: { ...overrides[selected.id], ...patch } });
  };
  const choose = (entry: IsoCatalogEntry) => {
    if (entry.available === 'soon') return;
    if (entry.available === 'library' && entry.mechanismId) {
      onOpenMechanism(entry.mechanismId);
      return;
    }
    if (!selected || !entry.jointType) {
      onNotice('Sélectionnez d’abord une liaison dans le graphe.', 'danger');
      return;
    }
    update({ type: entry.jointType });
    onNotice(`${entry.label} appliqué à ${selected.id}.`);
  };
  const vector = (key: 'point' | 'axis', index: number, value: number) => {
    if (!selected || !Number.isFinite(value)) return;
    const current = selected[key];
    const next: [number, number, number] = [current[0] ?? 0, current[1] ?? 0, current[2] ?? 0];
    next[index] = value;
    if (key === 'point') update({ point: next });
    else update({ axis: next });
  };

  return (
    <section aria-labelledby="iso-editor-title" className="border-line border-t p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 id="iso-editor-title" className="font-semibold">
          Éditeur ISO 3952
        </h2>
        <Badge tone="neutral">20 symboles</Badge>
      </div>
      <fieldset className="mt-3 flex flex-wrap gap-1" aria-label="Modes d’édition">
        <Button
          size="sm"
          variant={mode === 'deplacer' ? 'secondary' : 'ghost'}
          aria-pressed={mode === 'deplacer'}
          onClick={() => setMode('deplacer')}
        >
          Déplacer
        </Button>
        {(['relier', 'aimant', 'chainer'] as const).map((item) => (
          <Button key={item} size="sm" variant="ghost" disabled title="bientôt — mode non implémenté">
            {item === 'relier' ? 'Relier Barre' : item === 'aimant' ? 'Aimant' : 'Chaîner'}
          </Button>
        ))}
      </fieldset>
      <p className="mt-2 text-ink-muted text-xs">
        Relier Barre, Aimant et Chaîner : bientôt. Déplacer édite le point et l’axe de la liaison
        sélectionnée.
      </p>
      <label className="mt-3 block text-ink-muted text-sm" htmlFor="iso-search">
        Rechercher un symbole ISO
      </label>
      <input
        id="iso-search"
        value={query}
        onChange={(event) => setQuery(event.currentTarget.value)}
        placeholder="Pivot, ISO-R, ressort…"
        className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-2 text-ink"
      />
      <div className="mt-2 flex flex-wrap gap-1">
        {ISO_FILTERS.map((item) => (
          <Button
            key={item.id}
            size="sm"
            variant={filter === item.id ? 'secondary' : 'ghost'}
            aria-pressed={filter === item.id}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </Button>
        ))}
      </div>
      <div className="modeling-scroll mt-3 grid max-h-64 grid-cols-2 gap-2 overflow-y-auto pr-1">
        {entries.map((entry) => (
          <Button
            key={entry.id}
            size="sm"
            variant="ghost"
            disabled={entry.available === 'soon'}
            title={entry.note}
            aria-label={`Choisir ${entry.label} ${entry.code}${entry.available === 'soon' ? ' bientôt' : ''}`}
            className="h-auto min-h-16 flex-col items-start gap-1 whitespace-normal px-2 py-2 text-left"
            onClick={() => choose(entry)}
          >
            <span className="flex w-full items-center gap-2">
              <Glyph entry={entry} />
              <span>{entry.label}</span>
            </span>{' '}
            <span className="flex items-center gap-1 text-xs text-ink-muted">
              {entry.code}
              {entry.available === 'soon' && (
                <>
                  {' '}
                  <Badge tone="neutral">bientôt</Badge>
                </>
              )}
            </span>
          </Button>
        ))}
      </div>
      {entries.length === 0 && (
        <p className="mt-3 text-ink-muted text-sm">Aucun symbole ne correspond à cette recherche.</p>
      )}

      <h3 className="mt-4 font-semibold">Liaisons du modèle</h3>
      <div className="mt-2 flex flex-wrap gap-1">
        {joints.map((joint) => (
          <Button
            key={joint.id}
            size="sm"
            variant={selected?.id === joint.id ? 'secondary' : 'ghost'}
            aria-pressed={selected?.id === joint.id}
            onClick={() => setSelectedId(joint.id)}
          >
            {joint.id}
          </Button>
        ))}
      </div>
      {selected && (
        <div className="mt-3 border-line border-t pt-3">
          <label className="block text-ink-muted text-sm" htmlFor="iso-joint-type">
            Type de {selected.id}
          </label>
          <select
            id="iso-joint-type"
            value={selected.type}
            className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-2 text-ink"
            onChange={(event) => update({ type: event.currentTarget.value as JointType })}
          >
            {(Object.keys(JOINTS) as JointType[]).map((type) => (
              <option key={type} value={type}>
                {JOINTS[type].label}
              </option>
            ))}
          </select>
          {mode === 'deplacer' && (
            <div className="mt-3 grid grid-cols-3 gap-2">
              {(['point', 'axis'] as const).map((key) => (
                <fieldset key={key} className="col-span-3">
                  <legend className="text-ink-muted text-xs">{key === 'point' ? 'Point (mm)' : 'Axe'}</legend>
                  <div className="mt-1 grid grid-cols-3 gap-2">
                    {([0, 1, 2] as const).map((index) => (
                      <label key={index} className="text-ink-muted text-xs">
                        {['X', 'Y', 'Z'][index]}
                        <input
                          type="number"
                          step="any"
                          aria-label={`${key === 'point' ? 'Point' : 'Axe'} ${['X', 'Y', 'Z'][index]}`}
                          value={selected[key][index]}
                          className="mt-1 h-9 w-full rounded-md border border-line-strong bg-sunken px-2 text-ink"
                          onChange={(event) => vector(key, index, event.currentTarget.valueAsNumber)}
                        />
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>
          )}
          <Button size="sm" variant="ghost" className="mt-3" onClick={() => onOverrides({})}>
            Réinitialiser l’édition
          </Button>
        </div>
      )}
    </section>
  );
}
