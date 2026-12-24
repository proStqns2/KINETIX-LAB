import { LIBRARY, type MechanismDef, type Params } from '@kinetix/domain-kinematics';
import {
  DIRECTIONS,
  FLOW_KINDS,
  type LabEdge,
  type LabEdgeKind,
  LabEdge as LabEdgeSchema,
  type LabNode,
  type LabNodeKind,
  LabNode as LabNodeSchema,
  type LabProject,
  LabProject as LabProjectSchema,
  projectFromSparkSearch,
  VISIBILITIES,
} from '@kinetix/modeling-core';
import { Button } from '@kinetix/ui';
import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { EDGE_LABELS, NODE_LABELS } from './graph';

interface InspectorProps {
  project: LabProject;
  def: MechanismDef;
  node: LabNode | null;
  edge: LabEdge | null;
  onNode: (node: LabNode) => void;
  onEdge: (edge: LabEdge) => void;
  onDeleteNode: (id: string) => void;
  onDeleteEdge: (id: string) => void;
  onParams: (params: Params) => void;
  onMechanism: (id: string) => void;
  onMeta: (patch: Partial<LabProject['projectMeta']>) => void;
}

const message = (error: unknown): string => (error instanceof Error ? error.message : String(error));
const report = (action: string, error: unknown): string => {
  console.error(action, error);
  return message(error);
};

function ParamEditor({
  project,
  def,
  onParams,
}: {
  project: LabProject;
  def: MechanismDef;
  onParams: (params: Params) => void;
}) {
  const values = useMemo(
    () =>
      Object.fromEntries(
        def.params.map((param) => [param.id, String(project.projectMeta.params[param.id] ?? param.default)]),
      ),
    [def, project.projectMeta.params],
  );
  const [draft, setDraft] = useState<Record<string, string>>(values);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => setDraft(values), [values]);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    try {
      const next = projectFromSparkSearch(project, { m: def.id, ...draft });
      onParams(next.projectMeta.params);
      setError(null);
    } catch (cause) {
      setError(report('Paramètres SI refusés.', cause));
    }
  };
  return (
    <form onSubmit={submit} className="mt-3">
      <div className="grid grid-cols-2 gap-2">
        {def.params.map((param) => (
          <label key={param.id} className="text-ink-muted text-xs">
            {param.symbol} · {param.label}
            <input
              type="number"
              step={param.step}
              min={param.min}
              max={param.max}
              required
              className="mt-1 h-9 w-full rounded-md border border-line-strong bg-sunken px-2 text-ink"
              value={draft[param.id] ?? ''}
              onChange={(event) => setDraft((current) => ({ ...current, [param.id]: event.target.value }))}
            />
          </label>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-danger text-xs">
          {error}
        </p>
      )}
      <Button type="submit" size="sm" className="mt-2">
        Appliquer les paramètres
      </Button>
    </form>
  );
}

function NodeEditor({
  node,
  onSave,
  onDelete,
}: {
  node: LabNode;
  onSave: (node: LabNode) => void;
  onDelete: (id: string) => void;
}) {
  const [draft, setDraft] = useState<LabNode>(() => ({ ...node, position: { ...node.position } }));
  const [error, setError] = useState<string | null>(null);
  useEffect(() => setDraft({ ...node, position: { ...node.position } }), [node]);
  const patch = (value: Partial<LabNode>) => setDraft((current) => ({ ...current, ...value }));
  const attributes = draft.attributes ?? [];
  const patchAttribute = (index: number, value: Partial<(typeof attributes)[number]>) =>
    patch({
      attributes: attributes.map((attribute, i) => (i === index ? { ...attribute, ...value } : attribute)),
    });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    try {
      onSave(LabNodeSchema.parse(draft));
      setError(null);
    } catch (cause) {
      setError(report('Nœud refusé.', cause));
    }
  };
  return (
    <form onSubmit={submit} className="mt-4 space-y-3">
      <div>
        <span className="text-ink-muted text-xs">
          {NODE_LABELS[node.kind]} · {node.id}
        </span>
        <h2 className="mt-1 font-semibold text-lg">Propriétés du nœud</h2>
      </div>
      <label className="block text-sm">
        Nom
        <input
          required
          maxLength={80}
          className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-2"
          value={draft.name}
          onChange={(event) => patch({ name: event.target.value })}
        />
      </label>
      <label className="block text-sm">
        Type
        <select
          className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-2"
          value={draft.kind}
          onChange={(event) => patch({ kind: event.target.value as LabNodeKind })}
        >
          {Object.entries(NODE_LABELS).map(([kind, label]) => (
            <option key={kind} value={kind}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        Stéréotype
        <input
          maxLength={60}
          className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-2"
          value={draft.stereotype ?? ''}
          onChange={(event) => patch({ stereotype: event.target.value || undefined })}
        />
      </label>
      <label className="block text-sm">
        Texte / exigence
        <textarea
          rows={4}
          maxLength={4000}
          className="mt-1 w-full rounded-md border border-line-strong bg-sunken p-2"
          value={draft.text ?? ''}
          onChange={(event) => patch({ text: event.target.value || undefined })}
        />
      </label>
      {(draft.kind === 'interfaceBlock' || draft.kind === 'port') && (
        <fieldset className="rounded-md border border-line p-3">
          <legend className="px-1 text-sm">Port et flux</legend>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs">
              Direction
              <select
                className="mt-1 h-9 w-full rounded-md border border-line-strong bg-sunken px-1"
                value={draft.port?.direction ?? 'inout'}
                onChange={(event) =>
                  patch({
                    port: {
                      direction: event.target.value as (typeof DIRECTIONS)[number],
                      flow: draft.port?.flow ?? 'information',
                    },
                  })
                }
              >
                {DIRECTIONS.map((direction) => (
                  <option key={direction} value={direction}>
                    {direction}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs">
              Flux
              <select
                className="mt-1 h-9 w-full rounded-md border border-line-strong bg-sunken px-1"
                value={draft.port?.flow ?? 'information'}
                onChange={(event) =>
                  patch({
                    port: {
                      direction: draft.port?.direction ?? 'inout',
                      flow: event.target.value as (typeof FLOW_KINDS)[number],
                    },
                  })
                }
              >
                {FLOW_KINDS.map((flow) => (
                  <option key={flow} value={flow}>
                    {flow}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </fieldset>
      )}
      {draft.kind === 'interfaceBlock' && (
        <fieldset className="rounded-md border border-line p-3">
          <legend className="px-1 text-sm">Attributs</legend>
          {attributes.map((attribute, index) => (
            <div
              key={`${attribute.name}-${attribute.type}`}
              className="mt-2 grid grid-cols-2 gap-2 border-line border-t pt-2 first:border-t-0"
            >
              <input
                aria-label={`Attribut ${index + 1} nom`}
                required
                className="h-9 rounded-md border border-line-strong bg-sunken px-2 text-sm"
                value={attribute.name}
                onChange={(event) => patchAttribute(index, { name: event.target.value })}
              />
              <input
                aria-label={`Attribut ${index + 1} type`}
                required
                className="h-9 rounded-md border border-line-strong bg-sunken px-2 text-sm"
                value={attribute.type}
                onChange={(event) => patchAttribute(index, { type: event.target.value })}
              />
              <select
                aria-label={`Attribut ${index + 1} visibilité`}
                className="h-9 rounded-md border border-line-strong bg-sunken px-1 text-sm"
                value={attribute.visibility}
                onChange={(event) =>
                  patchAttribute(index, { visibility: event.target.value as (typeof VISIBILITIES)[number] })
                }
              >
                {VISIBILITIES.map((visibility) => (
                  <option key={visibility} value={visibility}>
                    {visibility}
                  </option>
                ))}
              </select>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => patch({ attributes: attributes.filter((_, i) => i !== index) })}
              >
                Retirer
              </Button>
            </div>
          ))}
          <Button
            size="sm"
            variant="ghost"
            className="mt-2"
            onClick={() =>
              patch({
                attributes: [...attributes, { name: 'nouvelAttribut', type: 'string', visibility: 'public' }],
              })
            }
          >
            Ajouter un attribut
          </Button>
        </fieldset>
      )}
      <label className="block text-sm">
        Opérations (une par ligne)
        <textarea
          rows={2}
          className="mt-1 w-full rounded-md border border-line-strong bg-sunken p-2"
          value={(draft.operations ?? []).join('\n')}
          onChange={(event) =>
            patch({
              operations: event.target.value
                .split('\n')
                .map((line) => line.trim())
                .filter(Boolean),
            })
          }
        />
      </label>
      {(draft.kind === 'umlState' || draft.kind === 'state') && (
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm">
            Événement
            <input
              className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-2"
              value={draft.event ?? ''}
              onChange={(event) => patch({ event: event.target.value || undefined })}
            />
          </label>
          <label className="text-sm">
            Garde
            <input
              className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-2"
              value={draft.guard ?? ''}
              onChange={(event) => patch({ guard: event.target.value || undefined })}
            />
          </label>
        </div>
      )}
      {error && (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2 border-line border-t pt-3">
        <Button type="submit" size="sm" variant="primary">
          Enregistrer le nœud
        </Button>
        <Button size="sm" variant="ghost" onClick={() => onDelete(node.id)}>
          Supprimer
        </Button>
      </div>
    </form>
  );
}

function EdgeEditor({
  edge,
  onSave,
  onDelete,
}: {
  edge: LabEdge;
  onSave: (edge: LabEdge) => void;
  onDelete: (id: string) => void;
}) {
  const [draft, setDraft] = useState<LabEdge>({ ...edge });
  const [error, setError] = useState<string | null>(null);
  useEffect(() => setDraft({ ...edge }), [edge]);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    try {
      onSave(LabEdgeSchema.parse(draft));
      setError(null);
    } catch (cause) {
      setError(report('Arête refusée.', cause));
    }
  };
  return (
    <form onSubmit={submit} className="mt-4 space-y-3">
      <div>
        <span className="text-ink-muted text-xs">Arête · {edge.id}</span>
        <h2 className="mt-1 font-semibold text-lg">Propriétés de la relation</h2>
      </div>
      <label className="block text-sm">
        Type
        <select
          className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-2"
          value={draft.kind}
          onChange={(event) => setDraft({ ...draft, kind: event.target.value as LabEdgeKind })}
        >
          {Object.entries(EDGE_LABELS).map(([kind, label]) => (
            <option key={kind} value={kind}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        Libellé
        <input
          maxLength={160}
          className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-2"
          value={draft.label ?? ''}
          onChange={(event) => setDraft({ ...draft, label: event.target.value || undefined })}
        />
      </label>
      <label className="block text-sm">
        Événement
        <input
          maxLength={500}
          className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-2"
          value={draft.event ?? ''}
          onChange={(event) => setDraft({ ...draft, event: event.target.value || undefined })}
        />
      </label>
      <label className="block text-sm">
        Garde
        <input
          maxLength={500}
          className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-2"
          value={draft.guard ?? ''}
          onChange={(event) => setDraft({ ...draft, guard: event.target.value || undefined })}
        />
      </label>
      {error && (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2 border-line border-t pt-3">
        <Button type="submit" size="sm" variant="primary">
          Enregistrer l’arête
        </Button>
        <Button size="sm" variant="ghost" onClick={() => onDelete(edge.id)}>
          Supprimer
        </Button>
      </div>
    </form>
  );
}

function ProjectEditor({
  project,
  def,
  onMechanism,
  onMeta,
}: {
  project: LabProject;
  def: MechanismDef;
  onMechanism: (id: string) => void;
  onMeta: (patch: Partial<LabProject['projectMeta']>) => void;
}) {
  const [title, setTitle] = useState(project.projectMeta.title);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => setTitle(project.projectMeta.title), [project.projectMeta.title]);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    try {
      const next = { ...project, projectMeta: { ...project.projectMeta, title } };
      LabProjectSchema.parse(next);
      onMeta({ title: next.projectMeta.title });
      setError(null);
    } catch (cause) {
      setError(report('Métadonnées refusées.', cause));
    }
  };
  return (
    <div className="mt-4">
      <h2 className="font-semibold text-lg">Projet et mécanisme</h2>
      <form onSubmit={submit} className="mt-3 space-y-3">
        <label className="block text-sm">
          Titre du projet
          <input
            required
            maxLength={120}
            className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-2"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <label className="block text-sm">
          Mécanisme de référence
          <select
            className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-2"
            value={def.id}
            onChange={(event) => onMechanism(event.target.value)}
          >
            {LIBRARY.map((mechanism) => (
              <option key={mechanism.id} value={mechanism.id}>
                {mechanism.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          Domaine
          <select
            className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-2"
            value={project.projectMeta.domain}
            onChange={(event) =>
              onMeta({ domain: event.target.value as LabProject['projectMeta']['domain'] })
            }
          >
            {['mécatronique', 'automatique', 'informatique', 'énergie', 'robotique'].map((domain) => (
              <option key={domain} value={domain}>
                {domain}
              </option>
            ))}
          </select>
        </label>
        {error && (
          <p role="alert" className="text-danger text-sm">
            {error}
          </p>
        )}
        <Button type="submit" size="sm">
          Enregistrer le titre
        </Button>
      </form>
    </div>
  );
}

export function Inspector(props: InspectorProps) {
  const {
    project,
    def,
    node,
    edge,
    onNode,
    onEdge,
    onDeleteNode,
    onDeleteEdge,
    onParams,
    onMechanism,
    onMeta,
  } = props;
  return (
    <div className="p-4">
      <details className="border-line border-b pb-3">
        <summary className="cursor-pointer font-semibold text-sm">Paramètres du mécanisme</summary>
        <ParamEditor project={project} def={def} onParams={onParams} />
      </details>
      {node ? (
        <NodeEditor node={node} onSave={onNode} onDelete={onDeleteNode} />
      ) : edge ? (
        <EdgeEditor edge={edge} onSave={onEdge} onDelete={onDeleteEdge} />
      ) : (
        <ProjectEditor project={project} def={def} onMechanism={onMechanism} onMeta={onMeta} />
      )}
    </div>
  );
}
