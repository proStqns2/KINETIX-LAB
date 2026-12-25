import {
  EDGE_KINDS,
  LAB_EXERCISES,
  type LabEdgeKind,
  type LabExercise,
  type LabNodeKind,
  type LabProject,
  type ModelingAiSuggestion,
} from '@kinetix/modeling-core';
import { Badge, Button } from '@kinetix/ui';
import { AiPanel } from './ai-panel';
import { EDGE_LABELS, NODE_LABELS } from './graph';
import { SynchronizationPanel } from './synchronization';

const SYSML_NODES: readonly LabNodeKind[] = [
  'requirement',
  'block',
  'interfaceBlock',
  'valueType',
  'constraintBlock',
  'actor',
  'useCase',
  'port',
];
const UML_NODES: readonly LabNodeKind[] = ['class', 'lifeline', 'umlState', 'activityAction', 'state'];

interface SidePanelProps {
  project: LabProject;
  exercise: LabExercise | null;
  activeExerciseId: string;
  hintLevel: number;
  connectionKind: LabEdgeKind;
  onExercise: (id: string | null) => void;
  onAddNode: (kind: LabNodeKind) => void;
  onHint: () => void;
  onConnectionKind: (kind: LabEdgeKind) => void;
  aiBusy: boolean;
  aiSuggestion: ModelingAiSuggestion | null;
  aiError: string | null;
  onSuggest: (prompt: string) => void;
  onApplyAi: () => void;
  onSyncProject: (project: LabProject) => void;
  onNotice: (text: string, tone?: 'ok' | 'danger') => void;
}

export function SidePanel({
  project,
  exercise,
  activeExerciseId,
  hintLevel,
  connectionKind,
  onExercise,
  onAddNode,
  onHint,
  onConnectionKind,
  aiBusy,
  aiSuggestion,
  aiError,
  onSuggest,
  onApplyAi,
  onSyncProject,
  onNotice,
}: SidePanelProps) {
  const mode = project.projectMeta.mode;
  const kinds = mode === 'sysml' ? SYSML_NODES : mode === 'uml' ? UML_NODES : [...SYSML_NODES, ...UML_NODES];
  return (
    <div className="divide-y divide-line">
      <section className="p-4" aria-labelledby="tp-title">
        <div className="flex items-center justify-between gap-2">
          <h2 id="tp-title" className="font-semibold text-lg">
            Travaux pratiques
          </h2>
          <Badge tone="accent">3 TP SI</Badge>
        </div>
        <label className="mt-3 block text-ink-muted text-sm" htmlFor="exercise-select">
          Exercice actif
        </label>
        <select
          id="exercise-select"
          className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-2 text-ink"
          value={activeExerciseId}
          onChange={(event) => onExercise(event.target.value || null)}
        >
          <option value="">Aucun objectif actif</option>
          {LAB_EXERCISES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
        {exercise ? (
          <div className="mt-4 text-sm">
            <p className="text-ink-muted">{exercise.statement}</p>
            <p className="mt-2 border-line border-l-2 pl-3 text-ink-muted">{exercise.systemData}</p>
            <div className="mt-4">
              <h3 className="font-medium">Indices progressifs</h3>
              <ol className="mt-2 list-decimal space-y-2 pl-5 text-ink-muted">
                {exercise.hints.slice(0, hintLevel).map((hint) => (
                  <li key={hint}>{hint}</li>
                ))}
              </ol>
              {hintLevel === 0 && <p className="mt-2 text-ink-muted">Aucun indice dévoilé.</p>}
              <Button
                size="sm"
                variant="ghost"
                className="mt-2 px-0"
                disabled={hintLevel >= exercise.hints.length}
                onClick={onHint}
              >
                {hintLevel >= exercise.hints.length
                  ? 'Tous les indices sont affichés'
                  : 'Afficher l’indice suivant'}
              </Button>
            </div>
          </div>
        ) : (
          <p className="mt-4 text-ink-muted text-sm">
            Aucun objectif actif : le score affichera explicitement cette absence.
          </p>
        )}
      </section>

      <SynchronizationPanel project={project} onProject={onSyncProject} onNotice={onNotice} />

      <section className="p-4" aria-labelledby="palette-title">
        <h2 id="palette-title" className="font-semibold text-lg">
          Palette
        </h2>
        <p className="mt-1 text-ink-muted text-sm">Ajoutez un nœud, puis reliez-le depuis ses ports.</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {kinds.map((kind) => (
            <Button
              key={kind}
              size="sm"
              variant="ghost"
              className="h-auto min-h-10 whitespace-normal px-2 text-left"
              onClick={() => onAddNode(kind)}
            >
              {NODE_LABELS[kind]}
            </Button>
          ))}
        </div>
        <label className="mt-4 block text-ink-muted text-sm" htmlFor="edge-kind">
          Type des nouvelles arêtes
        </label>
        <select
          id="edge-kind"
          className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-2 text-ink"
          value={connectionKind}
          onChange={(event) => onConnectionKind(event.target.value as LabEdgeKind)}
        >
          {EDGE_KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {EDGE_LABELS[kind]}
            </option>
          ))}
        </select>
      </section>

      <AiPanel
        busy={aiBusy}
        suggestion={aiSuggestion}
        error={aiError}
        onSuggest={onSuggest}
        onApply={onApplyAi}
      />
    </div>
  );
}
