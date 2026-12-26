import { JOINTS, type Joint, type JointType } from '@kinetix/domain-kinematics';
import { Badge, Button } from '@kinetix/ui';
import { useEffect, useState } from 'react';
import type { ScienceMode, SciencePrecision } from '@/shared/project/model';
import {
  reductionPoint,
  STATIC_COMPONENTS,
  staticWrenchNorm,
  staticWrenchRows,
  TORSION_COMPONENTS,
  torsorRows,
  transportWrench,
} from './profile';

export function scientific(value: number, precision: SciencePrecision): string {
  if (!Number.isFinite(value)) return 'N/A';
  return Object.is(value, -0) ? '0' : value.toLocaleString('fr-FR', { maximumSignificantDigits: precision });
}

export function vector(values: readonly number[], precision: SciencePrecision): string {
  return values.map((value) => scientific(value, precision)).join(' · ');
}

const TYPE_OPTIONS = Object.entries(JOINTS) as [JointType, (typeof JOINTS)[JointType]][];

interface JointDetailProps {
  joint: Joint;
  bodyNames: (id: string) => string;
  mode: ScienceMode;
  precision: SciencePrecision;
}

export function JointDetail({ joint, bodyNames, mode, precision }: JointDetailProps) {
  const [tab, setTab] = useState<'cinematique' | 'statique'>('cinematique');
  const [selectedStatic, setSelectedStatic] = useState(0);
  const [transport, setTransport] = useState<[number, number, number]>([0, 0, 0]);
  const kinematic = torsorRows(joint);
  const staticRows = staticWrenchRows(joint);
  const selected = staticRows[selectedStatic] ?? staticRows[0];
  const transported = selected ? transportWrench(selected.values, transport) : [];
  const reducedAt = selected ? reductionPoint(selected.values) : null;
  const dof = JOINTS[joint.type].dof;

  return (
    <section aria-labelledby="joint-detail-title" className="min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="joint-detail-title" className="font-semibold text-xl">
          Liaison {joint.id}
        </h2>
        <Badge tone="accent">{JOINTS[joint.type].label}</Badge>
        <Badge tone="neutral">{mode === 'etudiant' ? 'Lecture guidée' : 'Analyse complète'}</Badge>
      </div>
      <dl className="mt-4 divide-y divide-line border-line border-y text-sm">
        <div className="flex justify-between gap-4 py-2">
          <dt className="text-ink-muted">Solides</dt>
          <dd className="text-right">{joint.bodies.map(bodyNames).join(' ↔ ')}</dd>
        </div>
        <div className="flex justify-between gap-4 py-2">
          <dt className="text-ink-muted">Degrés de liberté</dt>
          <dd className="font-mono tnum">{dof}</dd>
        </div>
        <div className="flex justify-between gap-4 py-2">
          <dt className="text-ink-muted">Axe</dt>
          <dd className="text-right">{JOINTS[joint.type].axisRole}</dd>
        </div>
        <div className="flex justify-between gap-4 py-2">
          <dt className="text-ink-muted">Point</dt>
          <dd className="font-mono text-right tnum">
            {vector(
              joint.point.map((value) => value / 1000),
              precision,
            )}{' '}
            m
          </dd>
        </div>
        <div className="flex justify-between gap-4 py-2">
          <dt className="text-ink-muted">Direction</dt>
          <dd className="font-mono text-right tnum">{vector(joint.axis, precision)}</dd>
        </div>
      </dl>
      <p className="mt-3 rounded-md bg-sunken p-3 text-ink-muted text-sm">
        {mode === 'etudiant'
          ? `Rappel : cette liaison conserve ${dof} DDL. Les mouvements imposés sont les colonnes du torseur cinématique.`
          : `Analyse ingénieur : ${dof} DDL, ${6 - dof} composantes statiques indépendantes au maximum.`}
      </p>
      <fieldset className="mt-4 flex gap-2" aria-label="Type de torseur">
        <Button
          size="sm"
          variant={tab === 'cinematique' ? 'primary' : 'ghost'}
          aria-pressed={tab === 'cinematique'}
          onClick={() => setTab('cinematique')}
        >
          Cinématique
        </Button>
        <Button
          size="sm"
          variant={tab === 'statique' ? 'primary' : 'ghost'}
          aria-pressed={tab === 'statique'}
          onClick={() => setTab('statique')}
        >
          Statique
        </Button>
      </fieldset>

      {tab === 'cinematique' ? (
        <div className="mt-4">
          <h3 className="font-semibold">Torseur cinématique</h3>
          <p className="mt-1 text-ink-muted text-sm">
            Mouvements relatifs · longueurs normalisées à 1 000 mm.
          </p>
          {kinematic.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">Aucun mouvement relatif autorisé.</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <caption className="sr-only">Composantes du torseur cinématique de {joint.id}</caption>
                <thead>
                  <tr className="border-line border-b">
                    <th className="p-2">Base</th>
                    {TORSION_COMPONENTS.map((component) => (
                      <th key={component} className="p-2">
                        {component}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {kinematic.map((row) => (
                    <tr key={row.label} className="border-line border-b">
                      <th className="p-2 font-medium">{row.label}</th>
                      {row.values.map((value, index) => (
                        <td key={TORSION_COMPONENTS[index]} className="p-2 font-mono tnum">
                          {scientific(value, precision)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-4">
          <h3 className="font-semibold">Torseur statique</h3>
          <p className="mt-1 text-ink-muted text-sm">
            Base réciproque des mouvements · efforts en N, moments en N·m, point d’origine.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <caption className="sr-only">Base des torseurs statiques de {joint.id}</caption>
              <thead>
                <tr className="border-line border-b">
                  <th className="p-2">Inconnue</th>
                  {STATIC_COMPONENTS.map((component) => (
                    <th key={component} className="p-2">
                      {component}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {staticRows.map((row, index) => (
                  <tr
                    key={row.label}
                    className={`border-line border-b ${index === selectedStatic ? 'bg-elevated' : ''}`}
                    aria-selected={index === selectedStatic}
                  >
                    <th className="p-2 font-medium">
                      <button
                        type="button"
                        className="text-left underline underline-offset-4"
                        onClick={() => setSelectedStatic(index)}
                      >
                        {row.label}
                      </button>
                    </th>
                    {row.values.map((value, component) => (
                      <td key={STATIC_COMPONENTS[component]} className="p-2 font-mono tnum">
                        {scientific(value, precision)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {selected && (
            <div className="mt-4 rounded-md border border-line p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-medium text-sm">{selected.label} · transport du moment</h4>
                <span className="font-mono text-xs tnum">
                  ‖T‖ = {scientific(staticWrenchNorm(selected.values), precision)}
                </span>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {(['x', 'y', 'z'] as const).map((axis, index) => (
                  <label key={axis} className="text-ink-muted text-xs">
                    Point {axis.toUpperCase()} (m)
                    <input
                      type="number"
                      step="any"
                      value={transport[index]}
                      aria-label={`Point de transport ${axis.toUpperCase()} en mètres`}
                      onChange={(event) => {
                        const value = Number(event.currentTarget.value);
                        if (Number.isFinite(value)) {
                          const next: [number, number, number] = [...transport];
                          next[index] = value;
                          setTransport(next);
                        }
                      }}
                      className="mt-1 h-9 w-full rounded-md border border-line-strong bg-sunken px-2 font-mono text-ink"
                    />
                  </label>
                ))}
              </div>
              <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-ink-muted">Moment transporté [Mx, My, Mz]</dt>
                  <dd className="mt-1 font-mono tnum">{vector(transported.slice(3), precision)} N·m</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Point de réduction</dt>
                  <dd className="mt-1 font-mono tnum">
                    {reducedAt ? `${vector(reducedAt, precision)} m` : 'Indéterminé · effort resultant nul'}
                  </dd>
                </div>
              </dl>
              {mode === 'etudiant' && (
                <p className="mt-2 text-ink-muted text-xs">
                  Astuce : transportez le moment depuis l’origine vers le point choisi, sans modifier
                  l’effort.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

interface JointFormProps {
  joint: Joint;
  bodies: readonly { id: string; name: string }[];
  title: string;
  onSave: (joint: Joint) => void;
  onCancel: () => void;
}

export function JointForm({ joint, bodies, title, onSave, onCancel }: JointFormProps) {
  const [draft, setDraft] = useState<Joint>(() => ({
    ...joint,
    bodies: [...joint.bodies],
    point: [...joint.point],
    axis: [...joint.axis],
  }));
  const [error, setError] = useState<string | null>(null);
  useEffect(
    () => setDraft({ ...joint, bodies: [...joint.bodies], point: [...joint.point], axis: [...joint.axis] }),
    [joint],
  );
  const patch = (value: Partial<Joint>) => setDraft((current) => ({ ...current, ...value }));
  const vectorField = (key: 'point' | 'axis', index: number, value: number) => {
    const next: [number, number, number] = [...draft[key]];
    next[index] = value;
    patch({ [key]: next });
  };
  const save = () => {
    try {
      onSave(draft);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  };
  return (
    <section aria-labelledby="joint-form-title" className="rounded-lg border border-accent bg-sunken p-4">
      <h2 id="joint-form-title" className="font-semibold text-lg">
        {title}
      </h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          Identifiant
          <input
            value={draft.id}
            aria-label="Identifiant de la liaison"
            onChange={(event) => patch({ id: event.currentTarget.value })}
            className="mt-1 h-10 w-full rounded-md border border-line-strong bg-surface px-3 font-mono text-ink"
          />
        </label>
        <label className="text-sm">
          Nom d’usage
          <input
            value={draft.name ?? ''}
            aria-label="Nom d’usage de la liaison"
            onChange={(event) => patch({ name: event.currentTarget.value })}
            className="mt-1 h-10 w-full rounded-md border border-line-strong bg-surface px-3 text-ink"
          />
        </label>
        <label className="text-sm">
          Type ISO 3952
          <select
            value={draft.type}
            aria-label="Type de la liaison"
            onChange={(event) => patch({ type: event.currentTarget.value as JointType })}
            className="mt-1 h-10 w-full rounded-md border border-line-strong bg-surface px-3 text-ink"
          >
            {TYPE_OPTIONS.map(([type, info]) => (
              <option key={type} value={type}>
                {info.label}
              </option>
            ))}
          </select>
        </label>
        {([0, 1] as const).map((index) => (
          <label key={index} className="text-sm">
            Solide {index === 0 ? 'A' : 'B'}
            <select
              value={draft.bodies[index]}
              aria-label={`Solide ${index === 0 ? 'A' : 'B'} de la liaison`}
              onChange={(event) => {
                const next = [...draft.bodies] as [string, string];
                next[index] = event.currentTarget.value;
                patch({ bodies: next });
              }}
              className="mt-1 h-10 w-full rounded-md border border-line-strong bg-surface px-3 text-ink"
            >
              {bodies.map((body) => (
                <option key={body.id} value={body.id}>
                  {body.name}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {(['point', 'axis'] as const).map((key) => (
        <fieldset key={key} className="mt-4">
          <legend className="font-medium text-sm">{key === 'point' ? 'Point (mm)' : 'Axe (vecteur)'}</legend>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {([0, 1, 2] as const).map((index) => (
              <label key={index} className="text-ink-muted text-xs">
                {['X', 'Y', 'Z'][index]}
                <input
                  type="number"
                  step="any"
                  value={draft[key][index]}
                  aria-label={`${key === 'point' ? 'Point' : 'Axe'} ${['X', 'Y', 'Z'][index]}`}
                  onChange={(event) => {
                    const value = Number(event.currentTarget.value);
                    if (Number.isFinite(value)) vectorField(key, index, value);
                  }}
                  className="mt-1 h-9 w-full rounded-md border border-line-strong bg-surface px-2 font-mono text-ink"
                />
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      {draft.type === 'helicoidale' && (
        <label className="mt-4 block text-sm">
          Pas (mm/tour)
          <input
            type="number"
            step="any"
            value={draft.pitch ?? 1}
            aria-label="Pas hélicoïdal en millimètres par tour"
            onChange={(event) => patch({ pitch: Number(event.currentTarget.value) })}
            className="mt-1 h-10 w-full rounded-md border border-line-strong bg-surface px-3 font-mono text-ink"
          />
        </label>
      )}
      {error && (
        <p role="alert" className="mt-3 text-danger text-sm">
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" onClick={save}>
          Enregistrer la liaison
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>
          Annuler
        </Button>
      </div>
    </section>
  );
}
