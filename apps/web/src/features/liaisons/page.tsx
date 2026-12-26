import {
  defaultParams,
  equivalenceClasses,
  findMechanism,
  JOINTS,
  type Joint,
  type JointType,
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
import { withProjectJoints } from '@/shared/project/joints';
import { resolveProjectModel, type ScienceMode, type SciencePrecision } from '@/shared/project/model';
import { useProject } from '@/store/project';
import { JointDetail, JointForm } from './detail';
import { JOINT_CATALOG, type JointCatalogEntry, jointMatches } from './profile';

function nextJointId(joints: readonly Joint[]): string {
  let index = joints.length + 1;
  while (joints.some((joint) => joint.id === `L${index}`)) index += 1;
  return `L${index}`;
}

function blankJoint(stateJoints: readonly Joint[], bodies: readonly { id: string; name: string }[]): Joint {
  const [a, b] = bodies.length >= 2 ? [bodies[0]?.id ?? '', bodies[1]?.id ?? ''] : ['', ''];
  return {
    id: nextJointId(stateJoints),
    type: 'pivot',
    bodies: [a, b],
    point: [0, 0, 0],
    axis: [0, 0, 1],
    name: 'Nouvelle liaison',
  };
}

function catalogJoint(
  entry: JointCatalogEntry,
  joints: readonly Joint[],
  bodies: readonly { id: string; name: string }[],
): Joint {
  const base = blankJoint(joints, bodies);
  const type = entry.id as JointType;
  return {
    ...base,
    id: nextJointId(joints),
    type,
    name: entry.label,
    axis:
      type === 'glissiere' || type === 'lineaire-annulaire' || type === 'lineaire-rectiligne'
        ? [1, 0, 0]
        : [0, 0, 1],
    ...(type === 'helicoidale' ? { pitch: 1 } : {}),
  };
}

interface WorkspaceProps {
  def: MechanismDef;
  params: Params;
  jointSet: readonly Joint[] | undefined;
  canEdit: boolean;
  mode: ScienceMode;
  precision: SciencePrecision;
  onJointSet: (joints: readonly Joint[]) => void;
}

function LiaisonsWorkspace({ def, params, jointSet, canEdit, mode, precision, onJointSet }: WorkspaceProps) {
  const [pose, setPose] = useState(() => def.driver(params).min);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ kind: 'new' | 'edit'; joint: Joint } | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [catalogQuery, setCatalogQuery] = useState('');
  const [catalogFamily, setCatalogFamily] = useState<'all' | 'elementaire' | 'transmission'>('all');
  const [catalogDof, setCatalogDof] = useState('all');
  const [catalogSelection, setCatalogSelection] = useState<JointCatalogEntry | null>(null);

  const editedDef = useMemo(() => withProjectJoints(def, jointSet), [def, jointSet]);
  const problem = def.check(params);
  const driver = def.driver(params);
  const q = Math.min(driver.max, Math.max(driver.min, pose));
  const analysis = useMemo(() => {
    if (problem) return { state: null, error: problem };
    try {
      const state = editedDef.at(params, q);
      return { state, error: null };
    } catch (cause) {
      return { state: null, error: cause instanceof Error ? cause.message : String(cause) };
    }
  }, [editedDef, params, problem, q]);
  const state = analysis.state;
  const classes = useMemo(() => (state ? equivalenceClasses(state) : []), [state]);
  const normalized = useMemo(() => {
    if (!state) return null;
    try {
      return normalizeMechanism(state);
    } catch {
      return null;
    }
  }, [state]);
  const joints = state?.joints ?? [];
  const bodies = state?.bodies ?? [];
  const bodyNames = (id: string): string => bodies.find((body) => body.id === id)?.name ?? id;
  const filtered = joints.filter((joint) => jointMatches(joint, query));
  const selected = joints.find((joint) => joint.id === selectedId) ?? filtered[0] ?? joints[0] ?? null;
  const catalog = JOINT_CATALOG.filter((entry) => {
    const needle = catalogQuery.trim().toLocaleLowerCase('fr');
    const matchesQuery =
      !needle || `${entry.label} ${entry.axisRole} ${entry.note}`.toLocaleLowerCase('fr').includes(needle);
    const matchesFamily = catalogFamily === 'all' || entry.category === catalogFamily;
    const matchesDof = catalogDof === 'all' || (entry.dof !== null && String(entry.dof) === catalogDof);
    return matchesQuery && matchesFamily && matchesDof;
  });

  const apply = (next: readonly Joint[]) => {
    try {
      onJointSet(next);
      setEditError(null);
      return true;
    } catch (cause) {
      setEditError(cause instanceof Error ? cause.message : String(cause));
      return false;
    }
  };
  const save = (joint: Joint) => {
    if (!editing) return;
    const next =
      editing.kind === 'new'
        ? [...joints, joint]
        : joints.map((current) => (current.id === editing.joint.id ? joint : current));
    if (apply(next)) {
      setSelectedId(joint.id);
      setEditing(null);
    }
  };
  const duplicate = (joint: Joint) => {
    const copy: Joint = {
      ...joint,
      id: nextJointId(joints),
      name: `${joint.name ?? JOINTS[joint.type].label} copie`,
      point: [joint.point[0], joint.point[1] + 10, joint.point[2]],
      bodies: [...joint.bodies],
    };
    if (apply([...joints, copy])) setSelectedId(copy.id);
  };
  const remove = (joint: Joint) => {
    if (apply(joints.filter((current) => current.id !== joint.id))) {
      setSelectedId(null);
      setEditing(null);
    }
  };
  const insertCatalog = (entry: JointCatalogEntry) => {
    if (entry.category !== 'elementaire' || !canEdit) return;
    const joint = catalogJoint(entry, joints, bodies);
    if (apply([...joints, joint])) {
      setSelectedId(joint.id);
      setCatalogSelection(entry);
    }
  };

  if (analysis.error || !state || !normalized) {
    return (
      <p role="alert" className="m-4 rounded-md border border-warn p-4 text-warn">
        {analysis.error ?? 'Le modèle ne peut pas être analysé.'}
      </p>
    );
  }

  return (
    <div className="min-w-0 flex-1">
      <MechanismPreview
        def={editedDef}
        params={params}
        q={q}
        className="h-auto w-full border-line border-b"
      />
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
      <div className="grid gap-6 p-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(22rem,1fr)]">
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
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="ghost" asChild>
                <Link to="/cinematique">Voir le parcours</Link>
              </Button>
              {canEdit && (
                <Button
                  size="sm"
                  onClick={() => setEditing({ kind: 'new', joint: blankJoint(joints, bodies) })}
                >
                  Nouvelle liaison
                </Button>
              )}
            </div>
          </div>
          <label htmlFor="joint-search" className="mt-4 block text-sm">
            Rechercher une liaison
          </label>
          <input
            id="joint-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
            placeholder="Pivot, glissière, Bâti, entrée…"
            className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-3 text-ink"
          />
          {editError && (
            <p role="alert" className="mt-3 rounded-md border border-danger p-3 text-danger text-sm">
              {editError}
            </p>
          )}
          {editing && canEdit && (
            <div className="mt-4">
              <JointForm
                key={`${editing.kind}-${editing.joint.id}`}
                joint={editing.joint}
                bodies={bodies}
                title={editing.kind === 'new' ? 'Ajouter une liaison' : `Modifier ${editing.joint.id}`}
                onSave={save}
                onCancel={() => setEditing(null)}
              />
            </div>
          )}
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
                    <th className="p-2">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((joint) => {
                    const active = selected?.id === joint.id;
                    return (
                      <tr
                        key={joint.id}
                        aria-selected={active}
                        data-active={active ? 'true' : undefined}
                        className={`cursor-pointer border-line border-b ${active ? 'bg-elevated text-ink' : 'hover:bg-sunken'}`}
                        onClick={() => setSelectedId(joint.id)}
                      >
                        <td className="p-2">
                          <button
                            type="button"
                            aria-label={`Détail de la liaison ${joint.id}`}
                            aria-pressed={active}
                            className="font-mono font-bold text-accent-ink underline underline-offset-4"
                            onClick={(event) => {
                              event.stopPropagation();
                              setSelectedId(joint.id);
                            }}
                          >
                            {joint.id}
                          </button>
                        </td>
                        <td className="p-2">{joint.name ?? JOINTS[joint.type].label}</td>
                        <td className="p-2 text-ink-muted">{joint.bodies.map(bodyNames).join(' ↔ ')}</td>
                        <td className="p-2 font-mono tnum">{JOINTS[joint.type].dof}</td>
                        <td className="p-2">
                          {canEdit && (
                            <div className="flex gap-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                aria-label={`Modifier ${joint.id}`}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  setEditing({ kind: 'edit', joint });
                                }}
                              >
                                Modifier
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                aria-label={`Dupliquer ${joint.id}`}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  duplicate(joint);
                                }}
                              >
                                Dupliquer
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                aria-label={`Supprimer ${joint.id}`}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  remove(joint);
                                }}
                              >
                                Supprimer
                              </Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <h3 className="mt-6 font-semibold">Classes d’équivalence</h3>
          <ul className="mt-2 space-y-2 text-sm">
            {classes.map((group) => (
              <li key={group.id} className="flex flex-wrap items-center gap-2">
                <span>{group.name}</span>
                <Badge tone="neutral">[{group.id}]</Badge>
                {group.ground && <Badge tone="accent">bâti</Badge>}
              </li>
            ))}
          </ul>
        </section>
        <div className="min-w-0">
          {selected ? (
            <JointDetail
              key={`${selected.id}:${selected.type}`}
              joint={selected}
              bodyNames={bodyNames}
              mode={mode}
              precision={precision}
            />
          ) : (
            <p className="text-ink-muted text-sm">Sélectionnez une liaison pour lire son torseur.</p>
          )}
        </div>
      </div>
      <section aria-labelledby="catalog-title" className="border-line border-t p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="catalog-title" className="font-semibold text-xl">
              Catalogue ISO 3952 et usages
            </h2>
            <p className="mt-1 text-ink-muted text-sm">
              11 contacts élémentaires et 9 usages de transmission. Recherche, famille et DDL filtrent le
              catalogue.
            </p>
          </div>
          <Badge tone="neutral">
            {catalog.length} / {JOINT_CATALOG.length}
          </Badge>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <label className="text-sm">
            Recherche
            <input
              type="search"
              value={catalogQuery}
              onChange={(event) => setCatalogQuery(event.currentTarget.value)}
              placeholder="rotule, appui, courroie…"
              className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-3 text-ink"
            />
          </label>
          <label className="text-sm">
            Famille
            <select
              value={catalogFamily}
              onChange={(event) => setCatalogFamily(event.currentTarget.value as typeof catalogFamily)}
              className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-3 text-ink"
            >
              <option value="all">Toutes</option>
              <option value="elementaire">ISO 3952</option>
              <option value="transmission">Transmission</option>
            </select>
          </label>
          <label className="text-sm">
            DDL
            <select
              value={catalogDof}
              onChange={(event) => setCatalogDof(event.currentTarget.value)}
              className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-3 text-ink"
            >
              <option value="all">Tous</option>
              {[0, 1, 2, 3, 4, 5].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        </div>
        {catalogSelection && (
          <p role="status" className="mt-3 rounded-md bg-sunken p-3 text-sm">
            {catalogSelection.label} · {catalogSelection.note}
          </p>
        )}
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {catalog.map((entry) => (
            <li key={entry.id} className="rounded-md border border-line p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className="text-left font-semibold underline underline-offset-4"
                  onClick={() => setCatalogSelection(entry)}
                >
                  {entry.label}
                </button>
                <Badge tone={entry.category === 'elementaire' ? 'accent' : 'neutral'}>
                  {entry.category === 'elementaire' ? 'ISO 3952' : 'Transmission'}
                </Badge>
              </div>
              <span className="mt-1 block text-ink-muted">
                {entry.dof === null ? 'Usage de transmission' : `DDL ${entry.dof}`} · {entry.axisRole}
              </span>
              <span className="mt-1 block text-ink-muted text-xs">{entry.note}</span>
              {entry.category === 'elementaire' && canEdit && (
                <Button size="sm" variant="ghost" className="mt-2" onClick={() => insertCatalog(entry)}>
                  Insérer dans le modèle
                </Button>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default function LiaisonsPage() {
  const model = useProject((state) => state.project.models.mechanism);
  const jointSets = useProject((state) => state.project.models.jointSets);
  const mode = useProject((state) => state.project.mode);
  const precision = useProject((state) => state.project.precision);
  const setMechanism = useProject((state) => state.setMechanism);
  const setJointSet = useProject((state) => state.setJointSet);
  const { def, params } = useMemo(() => resolveProjectModel(model), [model]);
  const isLibrary = !('spec' in model) && LIBRARY.some((item) => item.id === def.id);
  const choose = (id: string) => {
    const next = findMechanism(id);
    if (next) setMechanism({ id: next.id, params: defaultParams(next) });
  };
  const updateParam = (id: string, value: number) => {
    if ('spec' in model) return;
    setMechanism({ ...model, params: { ...model.params, [id]: value } });
  };
  return (
    <div className="flex flex-col">
      <header className="border-line border-b px-4 py-5 sm:px-6">
        <Badge tone="ok">ISO 3952 · projet partagé</Badge>
        <h1 className="mt-3 font-bold font-wide text-3xl">Liaisons · lexique du mouvement</h1>
        <p className="mt-2 max-w-3xl text-ink-muted">
          Créez, dupliquez et modifiez les contacts de votre système. Les torseurs cinématiques et statiques
          sont recalculés instantanément dans le projet Kinetix.
        </p>
        <Button asChild variant="ghost" size="sm" className="mt-3">
          <Link to="/workbench">Ouvrir Work &amp; Build</Link>
        </Button>
      </header>
      <div className="grid flex-1 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <aside
          aria-label="Configuration des liaisons"
          className="border-line border-b p-4 lg:border-r lg:border-b-0"
        >
          {isLibrary ? (
            <MechanismSelect value={def.id} onChange={choose} />
          ) : (
            <p className="font-semibold">{def.name}</p>
          )}
          <p className="mt-3 text-ink-muted text-sm">{def.summary}</p>
          {!isLibrary && (
            <p role="status" className="mt-3 rounded-md border border-warn p-3 text-warn text-sm">
              Ce modèle sémantique est en lecture seule dans cet atelier.
            </p>
          )}
          <div className="mt-5">
            <h2 className="mb-3 font-semibold">Dimensions</h2>
            <ParameterControls def={def} params={params} onChange={updateParam} disabled={!isLibrary} />
          </div>
        </aside>
        <LiaisonsWorkspace
          key={def.id}
          def={def}
          params={params}
          jointSet={isLibrary ? jointSets[def.id] : undefined}
          canEdit={isLibrary}
          mode={mode}
          precision={precision}
          onJointSet={(joints) => setJointSet(def.id, joints)}
        />
      </div>
    </div>
  );
}
