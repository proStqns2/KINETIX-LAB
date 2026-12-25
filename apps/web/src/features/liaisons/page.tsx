import {
  defaultParams,
  equivalenceClasses,
  JOINTS,
  type Joint,
  LIBRARY,
  type MechanismDef,
  normalizeMechanism,
  type Params,
} from '@kinetix/domain-kinematics';
import { Badge, Button, Slider } from '@kinetix/ui';
import { Link } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { formatValue } from '@/lib/format';
import { MechanismSelect, ParameterControls } from '@/shared/mechanism/controls';
import { MechanismPreview } from '@/shared/mechanism/preview';
import { JOINT_CATALOG, jointMatches, TORSION_COMPONENTS, torsorRows } from './profile';

function vector(value: readonly number[]): string {
  return value.map((item) => item.toFixed(2)).join(' · ');
}

function JointDetail({ joint }: { joint: Joint }) {
  const rows = torsorRows(joint);
  return (
    <section aria-labelledby="joint-detail-title" className="min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="joint-detail-title" className="font-semibold text-xl">
          Liaison {joint.id}
        </h2>
        <Badge tone="accent">{JOINTS[joint.type].label}</Badge>
      </div>
      <dl className="mt-4 divide-y divide-line border-line border-y text-sm">
        <div className="flex justify-between gap-4 py-2">
          <dt className="text-ink-muted">Solides</dt>
          <dd>{joint.bodies.join(' ↔ ')}</dd>
        </div>
        <div className="flex justify-between gap-4 py-2">
          <dt className="text-ink-muted">Degrés de liberté</dt>
          <dd className="font-mono tnum">{JOINTS[joint.type].dof}</dd>
        </div>
        <div className="flex justify-between gap-4 py-2">
          <dt className="text-ink-muted">Axe</dt>
          <dd className="text-right">{JOINTS[joint.type].axisRole}</dd>
        </div>
        <div className="flex justify-between gap-4 py-2">
          <dt className="text-ink-muted">Point</dt>
          <dd className="font-mono text-right tnum">{vector(joint.point)}</dd>
        </div>
        <div className="flex justify-between gap-4 py-2">
          <dt className="text-ink-muted">Direction</dt>
          <dd className="font-mono text-right tnum">{vector(joint.axis)}</dd>
        </div>
      </dl>
      <h3 className="mt-5 font-semibold">Torseur cinématique</h3>
      <p className="mt-1 text-ink-muted text-sm">
        Base des mouvements relatifs · longueurs normalisées à 1 000 mm.
      </p>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-ink-muted">Aucun mouvement relatif autorisé.</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <caption className="sr-only">Composantes des torseurs de la liaison {joint.id}</caption>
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
              {rows.map((row) => (
                <tr key={row.label} className="border-line border-b">
                  <th className="p-2 font-medium">{row.label}</th>
                  {row.values.map((value, index) => (
                    <td key={TORSION_COMPONENTS[index]} className="p-2 font-mono tnum">
                      {value.toFixed(3)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function LiaisonsWorkspace({ def, params }: { def: MechanismDef; params: Params }) {
  const [pose, setPose] = useState(() => def.driver(params).min);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const problem = def.check(params);
  const driver = def.driver(params);
  const q = Math.min(driver.max, Math.max(driver.min, pose));
  const state = useMemo(() => (problem ? null : def.at(params, q)), [def, params, problem, q]);
  const classes = useMemo(() => (state ? equivalenceClasses(state) : []), [state]);
  const normalized = useMemo(() => (state ? normalizeMechanism(state) : null), [state]);
  const joints = state?.joints ?? [];
  const filtered = joints.filter((joint) => jointMatches(joint, query));
  const selected = joints.find((joint) => joint.id === selectedId) ?? filtered[0] ?? joints[0] ?? null;

  if (problem || !state || !normalized) {
    return (
      <p role="alert" className="m-4 rounded-md border border-warn p-4 text-warn">
        {problem ?? 'Le modèle ne peut pas être analysé.'}
      </p>
    );
  }

  return (
    <div className="min-w-0 flex-1">
      <MechanismPreview def={def} params={params} q={q} className="h-auto w-full border-line border-b" />
      <div className="border-line border-b p-4">
        <div className="flex items-center justify-between gap-3 text-sm">
          <label htmlFor="liaisons-pose">Position d’inspection</label>
          <output htmlFor="liaisons-pose" className="font-mono tnum">
            {formatValue(q, driver.unit)}
          </output>
        </div>
        <Slider
          id="liaisons-pose"
          label="Position d’inspection des liaisons"
          value={q}
          min={driver.min}
          max={driver.max}
          step={driver.max > driver.min ? (driver.max - driver.min) / 360 : 1}
          valueText={formatValue(q, driver.unit)}
          disabled={driver.max === driver.min}
          onChange={setPose}
        />
      </div>
      <div className="grid gap-6 p-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(20rem,1fr)]">
        <section aria-labelledby="joints-title" className="min-w-0">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="joints-title" className="font-semibold text-xl">
                Liaisons du modèle
              </h2>
              <p className="mt-1 text-ink-muted text-sm">
                {normalized.joints.length} contacts conservés ·{' '}
                {state.joints.length - normalized.joints.length} assemblage interne(s)
              </p>
            </div>
            <Button size="sm" variant="ghost" asChild>
              <Link to="/cinematique">Voir le parcours</Link>
            </Button>
          </div>
          <label htmlFor="joint-search" className="mt-4 block text-sm">
            Rechercher une liaison
          </label>
          <input
            id="joint-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
            placeholder="Pivot, glissière, solide…"
            className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-3 text-ink"
          />
          {filtered.length === 0 ? (
            <p role="status" className="mt-4 text-ink-muted text-sm">
              Aucune liaison ne correspond à cette recherche.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <caption className="sr-only">Contacts du mécanisme {def.name}</caption>
                <thead>
                  <tr className="border-line border-b text-ink-muted text-xs">
                    <th className="p-2">Contact</th>
                    <th className="p-2">Type</th>
                    <th className="p-2">Solides</th>
                    <th className="p-2">DDL</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((joint) => (
                    <tr key={joint.id} className="border-line border-b">
                      <td className="p-2">
                        <button
                          type="button"
                          aria-label={`Détail de la liaison ${joint.id}`}
                          className="font-mono font-bold text-accent-ink underline underline-offset-4"
                          onClick={() => setSelectedId(joint.id)}
                        >
                          {joint.id}
                        </button>
                      </td>
                      <td className="p-2">{joint.name ?? JOINTS[joint.type].label}</td>
                      <td className="p-2 text-ink-muted">{joint.bodies.join(' ↔ ')}</td>
                      <td className="p-2 font-mono tnum">{JOINTS[joint.type].dof}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <h3 className="mt-6 font-semibold">Classes d’équivalence</h3>
          <ul className="mt-2 space-y-2 text-sm">
            {classes.map((group) => (
              <li key={group.id} className="flex flex-wrap items-center gap-2">
                <span>{group.name}</span>
                {group.ground && <Badge tone="neutral">bâti</Badge>}
              </li>
            ))}
          </ul>
        </section>
        <div className="min-w-0">
          {selected ? (
            <JointDetail joint={selected} />
          ) : (
            <p className="text-ink-muted text-sm">Sélectionnez une liaison pour lire son torseur.</p>
          )}
        </div>
      </div>
      <details className="border-line border-t p-4">
        <summary className="cursor-pointer font-semibold">
          Catalogue des {JOINT_CATALOG.length} liaisons et usages
        </summary>
        <p className="mt-2 text-ink-muted text-sm">
          11 contacts élémentaires ISO 3952 et 9 usages de transmission. Les usages n’ont pas de DDL ni de
          torseur implicite et ne sont pas exécutés par le solveur.
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {JOINT_CATALOG.map((entry) => (
            <li key={entry.id} className="rounded-md border border-line p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <strong>{entry.label}</strong>
                <Badge tone={entry.category === 'elementaire' ? 'accent' : 'neutral'}>
                  {entry.category === 'elementaire' ? 'ISO 3952' : 'Transmission'}
                </Badge>
              </div>
              <span className="mt-1 block text-ink-muted">
                {entry.dof === null ? 'Usage de transmission' : `DDL ${entry.dof}`} · {entry.axisRole}
              </span>
              <span className="mt-1 block text-ink-muted text-xs">{entry.note}</span>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

export default function LiaisonsPage() {
  const [selectedId, setSelectedId] = useState(LIBRARY[0]?.id ?? '');
  const def = LIBRARY.find((item) => item.id === selectedId) ?? LIBRARY[0];
  const [params, setParams] = useState<Params>(() => (def ? defaultParams(def) : {}));
  if (!def) return <p role="alert">La bibliothèque de mécanismes est vide.</p>;
  const choose = (id: string) => {
    setSelectedId(id);
    const next = LIBRARY.find((item) => item.id === id);
    if (next) setParams(defaultParams(next));
  };
  return (
    <div className="flex flex-col">
      <header className="border-line border-b px-4 py-5 sm:px-6">
        <Badge tone="ok">ISO 3952 · torseurs</Badge>
        <h1 className="mt-3 font-bold font-wide text-3xl">Liaisons · lexique du mouvement</h1>
        <p className="mt-2 max-w-3xl text-ink-muted">
          Explorez les contacts, les classes de solides et les torseurs calculés par le moteur cinématique.
        </p>
      </header>
      <div className="grid flex-1 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <aside
          aria-label="Configuration des liaisons"
          className="border-line border-b p-4 lg:border-r lg:border-b-0"
        >
          <MechanismSelect value={def.id} onChange={choose} />
          <p className="mt-3 text-ink-muted text-sm">{def.summary}</p>
          <div className="mt-5">
            <h2 className="mb-3 font-semibold">Dimensions</h2>
            <ParameterControls
              def={def}
              params={params}
              onChange={(id, value) => setParams((current) => ({ ...current, [id]: value }))}
            />
          </div>
        </aside>
        <LiaisonsWorkspace key={def.id} def={def} params={params} />
      </div>
    </div>
  );
}
