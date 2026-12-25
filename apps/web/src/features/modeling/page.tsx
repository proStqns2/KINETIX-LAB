import { defaultParams, findMechanism, type Params } from '@kinetix/domain-kinematics';
import {
  findExercise,
  LAB_VIEWS,
  type LabEdge,
  type LabEdgeKind,
  type LabNode,
  type LabNodeKind,
  type LabProject,
  type LabView,
  type ModelingAiSuggestion,
  mechanicalSnapshot,
  mergeAiSuggestion,
  projectForView,
  sparkSearchFor,
  validateProject,
  viewHasEdge,
  viewHasNode,
} from '@kinetix/modeling-core';
import { Button, Segmented } from '@kinetix/ui';
import { Link } from '@tanstack/react-router';
import { Redo2, Undo2 } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useStore } from 'zustand';
import { askModeling } from '@/lib/modeling-api';
import { useHealthStore } from '@/store/health';
import { useModeling } from '@/store/modeling';
import { DiagnosticsPanel } from './diagnostics';
import { ExportsPanel } from './exports';
import { Inspector } from './inspector';
import { MechanicsPanel } from './mechanics';
import { SidePanel } from './side-panel';
import { TraceabilityMatrix } from './traceability';
import { useModelingAddress } from './use-address';
import { useElkLayout } from './use-layout';

const Canvas = lazy(() => import('./canvas').then((module) => ({ default: module.ModelingCanvas })));
const MODE_OPTIONS = [
  { value: 'sysml', label: 'SysML' },
  { value: 'uml', label: 'UML' },
  { value: 'hybride', label: 'Hybride' },
] as const;
const RIGHT_TABS = [
  { id: 'inspecteur', label: 'Inspecteur' },
  { id: 'diagnostics', label: 'Diagnostics' },
  { id: 'matrice', label: 'Matrice' },
  { id: 'mesures', label: 'Mesures' },
] as const;
type RightTab = (typeof RIGHT_TABS)[number]['id'];

export default function ModelingPage() {
  const project = useModeling((state) => state.project);
  const activeExerciseId = useModeling((state) => state.activeExerciseId);
  const selectedNodeId = useModeling((state) => state.selectedNodeId);
  const selectedEdgeId = useModeling((state) => state.selectedEdgeId);
  const hintLevel = useModeling((state) => state.hintLevel);
  const setProject = useModeling((state) => state.setProject);
  const updateProject = useModeling((state) => state.updateProject);
  const setExercise = useModeling((state) => state.setExercise);
  const setParams = useModeling((state) => state.setParams);
  const addNode = useModeling((state) => state.addNode);
  const updateNode = useModeling((state) => state.updateNode);
  const removeNode = useModeling((state) => state.removeNode);
  const addEdge = useModeling((state) => state.addEdge);
  const updateEdge = useModeling((state) => state.updateEdge);
  const removeEdge = useModeling((state) => state.removeEdge);
  const selectNode = useModeling((state) => state.selectNode);
  const selectEdge = useModeling((state) => state.selectEdge);
  const setHintLevel = useModeling((state) => state.setHintLevel);
  const { undo, redo, pastStates, futureStates } = useStore(useModeling.temporal);
  const [connectionKind, setConnectionKind] = useState<LabEdgeKind>('satisfy');
  const [rightTab, setRightTab] = useState<RightTab>('inspecteur');
  const [view, setView] = useState<LabView>('bdd');
  const changeView = (next: LabView) => {
    setView(next);
    selectNode(null);
    selectEdge(null);
  };
  const [notice, setNotice] = useState<{ text: string; tone: 'ok' | 'danger' } | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<ModelingAiSuggestion | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const announce = useCallback((text: string, tone: 'ok' | 'danger' = 'ok') => {
    setNotice({ text, tone });
    if (tone === 'danger') console.error(text);
  }, []);
  const handleAddressError = useCallback((text: string) => announce(text, 'danger'), [announce]);
  const address = useModelingAddress(project, setProject, handleAddressError);

  const exercise = activeExerciseId ? (findExercise(activeExerciseId) ?? null) : null;
  const def = findMechanism(project.projectMeta.mechanismId ?? 'bielle-manivelle');
  const validation = useMemo(() => validateProject(project, exercise), [project, exercise]);
  const displayedProject = useMemo(() => projectForView(project, view), [project, view]);
  const snapshot = useMemo(
    () => (def ? mechanicalSnapshot(def, project.projectMeta.params) : null),
    [def, project.projectMeta.params],
  );
  const applyPositions = useCallback(
    (positions: Record<string, { x: number; y: number }>) => {
      updateProject((draft) => {
        for (const node of draft.nodes) {
          const position = positions[node.id];
          if (position) node.position = position;
        }
      });
    },
    [updateProject],
  );
  const layout = useElkLayout(displayedProject, applyPositions);
  const selectedNode = project.nodes.find((node) => node.id === selectedNodeId) ?? null;
  const selectedEdge = project.edges.find((edge) => edge.id === selectedEdgeId) ?? null;
  const canUndo = pastStates.length > 0;
  const canRedo = futureStates.length > 0;

  const travel = useCallback(
    (direction: 'undo' | 'redo') => {
      if (direction === 'undo' ? !canUndo : !canRedo) return;
      if (direction === 'undo') undo();
      else redo();
      selectNode(null);
      selectEdge(null);
    },
    [canUndo, canRedo, undo, redo, selectNode, selectEdge],
  );
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && target.closest('input, textarea, select')) return;
      if (!(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();
      if (key === 'z' || key === 'y') {
        event.preventDefault();
        travel(key === 'y' || event.shiftKey ? 'redo' : 'undo');
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [travel]);

  const changeMode = (mode: LabProject['projectMeta']['mode']) => {
    updateProject((draft) => {
      draft.projectMeta.mode = mode;
    });
    setConnectionKind(mode === 'sysml' ? 'satisfy' : mode === 'uml' ? 'message' : 'dependency');
  };
  const add = (kind: LabNodeKind) => {
    const index = project.nodes.length;
    const id = addNode(kind, { x: 60 + (index % 4) * 230, y: 60 + Math.floor(index / 4) * 140 });
    if (!id) {
      announce('Le nœud n’a pas pu être ajouté.', 'danger');
      return;
    }
    const destination =
      LAB_VIEWS.find((item) => item.id === view && viewHasNode(item, kind)) ??
      LAB_VIEWS.find((item) => viewHasNode(item, kind));
    if (destination && destination.id !== view) setView(destination.id);
  };
  const connect = (kind: LabEdgeKind, source: string, target: string) => {
    const sourceNode = project.nodes.find((node) => node.id === source);
    const targetNode = project.nodes.find((node) => node.id === target);
    const destination =
      sourceNode && targetNode
        ? LAB_VIEWS.find(
            (item) =>
              viewHasEdge(item, kind) &&
              viewHasNode(item, sourceNode.kind) &&
              viewHasNode(item, targetNode.kind),
          )
        : undefined;
    if (!destination) {
      announce(
        'Cette relation n’appartient à aucune des sept vues ; choisissez des extrémités compatibles.',
        'danger',
      );
      return;
    }
    if (destination.id !== view) setView(destination.id);
    if (!addEdge(kind, source, target))
      announce('Relation refusée : vérifiez les extrémités et les doublons.', 'danger');
  };
  const saveNode = (node: LabNode) => updateNode(node.id, node);
  const saveEdge = (edge: LabEdge) => updateEdge(edge.id, edge);
  const changeMechanism = (id: string) => {
    const next = findMechanism(id);
    if (!next) {
      announce(`Mécanisme inconnu : ${id}.`, 'danger');
      return;
    }
    setProject({
      ...project,
      projectMeta: { ...project.projectMeta, mechanismId: id, params: defaultParams(next) },
    });
  };
  const changeMeta = (patch: Partial<LabProject['projectMeta']>) =>
    updateProject((draft) => {
      Object.assign(draft.projectMeta, patch);
    });
  const changeParams = (params: Params) => setParams(params);

  const requestAi = async (prompt: string) => {
    if (!def) {
      announce('Aucun mécanisme de référence pour la suggestion IA.', 'danger');
      return;
    }
    setAiBusy(true);
    setAiError(null);
    setAiSuggestion(null);
    try {
      const response = await askModeling({
        prompt,
        mode: project.projectMeta.mode,
        mechanismId: def.id,
      });
      if (!response.ok) {
        setAiError(response.message);
        announce(`Repli local : ${response.message}`, 'danger');
        return;
      }
      setAiSuggestion(response.suggestion);
      announce('Suggestion reçue ; relecture humaine et validation locale requises.');
    } catch (error) {
      const text = error instanceof Error ? error.message : String(error);
      console.error('Suggestion IA du laboratoire impossible.', error);
      setAiError(text);
      announce(`Repli local : ${text}`, 'danger');
    } finally {
      setAiBusy(false);
      void useHealthStore.getState().refresh();
    }
  };
  const applyAi = () => {
    if (!aiSuggestion) return;
    try {
      const next = mergeAiSuggestion(project, aiSuggestion);
      setProject(next);
      setAiSuggestion(null);
      setAiError(null);
      announce('Suggestion appliquée ; les diagnostics et le layout sont recalculés localement.');
    } catch (error) {
      const text = error instanceof Error ? error.message : String(error);
      console.error('Suggestion IA refusée par la fusion locale.', error);
      setAiError(text);
      announce(`Suggestion non appliquée : ${text}`, 'danger');
    }
  };

  return (
    <div className="relative isolate flex flex-col xl:grid xl:h-[calc(100dvh-3.5rem)] xl:grid-cols-[18rem_minmax(0,1fr)_22rem]">
      <aside
        aria-label="Palette, travaux pratiques et IA"
        className="relative overflow-y-auto border-line max-xl:border-b xl:border-r"
      >
        <SidePanel
          project={project}
          exercise={exercise}
          activeExerciseId={activeExerciseId}
          hintLevel={hintLevel}
          connectionKind={connectionKind}
          onExercise={(id) => {
            if (!setExercise(id)) announce('Exercice inconnu.', 'danger');
          }}
          onAddNode={add}
          onHint={() => setHintLevel(hintLevel + 1)}
          onConnectionKind={setConnectionKind}
          aiBusy={aiBusy}
          aiSuggestion={aiSuggestion}
          aiError={aiError}
          onSuggest={requestAi}
          onApplyAi={applyAi}
          onSyncProject={setProject}
          onNotice={announce}
        />
      </aside>

      <section
        aria-label="Canevas du laboratoire"
        className="relative flex min-h-0 min-w-0 flex-col border-line max-xl:border-b"
      >
        <div className="flex flex-wrap items-center gap-2 border-line border-b bg-canvas/80 px-3 py-2">
          <h1 className="mr-auto font-bold font-wide text-xl">Laboratoire SysML &amp; UML</h1>
          <Segmented
            label="Mode du diagramme"
            value={project.projectMeta.mode}
            options={MODE_OPTIONS}
            onChange={changeMode}
          />
          <label htmlFor="diagram-view" className="text-ink-muted text-sm">
            Vue
          </label>
          <select
            id="diagram-view"
            value={view}
            onChange={(event) => changeView(event.currentTarget.value as LabView)}
            className="h-9 max-w-44 rounded-md border border-line-strong bg-sunken px-2 text-sm text-ink"
          >
            {LAB_VIEWS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Annuler"
            title="Annuler (Ctrl Z)"
            disabled={!canUndo}
            onClick={() => travel('undo')}
          >
            <Undo2 size={18} aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Rétablir"
            title="Rétablir (Ctrl Y)"
            disabled={!canRedo}
            onClick={() => travel('redo')}
          >
            <Redo2 size={18} aria-hidden="true" />
          </Button>
          <Button size="sm" variant="ghost" disabled={layout.status === 'loading'} onClick={layout.rerun}>
            Organiser
          </Button>
          {def && (
            <Button size="sm" variant="secondary" asChild>
              <Link to="/spark" search={sparkSearchFor(project)}>
                Ouvrir dans SI-Spark
              </Link>
            </Button>
          )}
        </div>
        <div
          className="flex flex-wrap items-center gap-2 border-line border-b px-3 py-1.5 text-xs"
          role="status"
        >
          <span>
            {layout.status === 'loading'
              ? 'Organisation ELK en cours…'
              : layout.status === 'ready'
                ? 'Layout ELK à jour'
                : layout.status === 'error'
                  ? 'Repli local appliqué'
                  : 'Layout initial'}
          </span>
          <span className="text-ink-muted">{LAB_VIEWS.find((item) => item.id === view)?.description}</span>
          <span className="text-ink-muted">
            {project.nodes.length} nœud(s) · {project.edges.length} arête(s)
          </span>
          {layout.error && <span className="text-warn">{layout.error}</span>}
        </div>
        {address.error && (
          <p role="alert" className="border-line border-b px-3 py-2 text-danger text-sm">
            {address.error}
          </p>
        )}
        {notice && (
          <p
            role={notice.tone === 'danger' ? 'alert' : 'status'}
            className={`border-line border-b px-3 py-2 text-sm ${notice.tone === 'danger' ? 'text-danger' : 'text-ok'}`}
          >
            {notice.text}
          </p>
        )}
        <div className="h-[56dvh] min-h-80 bg-canvas/60 xl:h-auto xl:min-h-0 xl:flex-1">
          <Suspense fallback={<p className="p-4 text-ink-muted text-sm">Chargement du canevas…</p>}>
            <Canvas
              project={project}
              view={view}
              diagnostics={validation.diagnostics}
              selectedNodeId={selectedNodeId}
              selectedEdgeId={selectedEdgeId}
              connectionKind={connectionKind}
              onChange={setProject}
              onSelectNode={selectNode}
              onSelectEdge={selectEdge}
              onConnect={connect}
              onRejected={() => announce('Connexion impossible : choisissez deux nœuds distincts.', 'danger')}
            />
          </Suspense>
        </div>
      </section>

      <aside aria-label="Inspecteur, diagnostics et matrice" className="relative overflow-y-auto border-line">
        <fieldset className="flex flex-wrap gap-1 border-line border-b p-2">
          <legend className="sr-only">Panneaux de droite</legend>
          {RIGHT_TABS.map((tab) => (
            <Button
              key={tab.id}
              size="sm"
              variant={rightTab === tab.id ? 'secondary' : 'ghost'}
              aria-pressed={rightTab === tab.id}
              onClick={() => setRightTab(tab.id)}
            >
              {tab.label}
            </Button>
          ))}
        </fieldset>
        <div className="p-4">
          {!def && (
            <p role="alert" className="text-danger text-sm">
              Le mécanisme de référence est inconnu.
            </p>
          )}
          {rightTab === 'inspecteur' && def && (
            <Inspector
              project={project}
              def={def}
              node={selectedNode}
              edge={selectedEdge}
              onNode={saveNode}
              onEdge={saveEdge}
              onDeleteNode={removeNode}
              onDeleteEdge={removeEdge}
              onParams={changeParams}
              onMechanism={changeMechanism}
              onMeta={changeMeta}
            />
          )}
          {rightTab === 'diagnostics' && <DiagnosticsPanel result={validation} />}
          {rightTab === 'matrice' && <TraceabilityMatrix project={project} result={validation} />}
          {rightTab === 'mesures' && <MechanicsPanel snapshot={snapshot} />}
        </div>
        <ExportsPanel project={project} onNotice={announce} />
      </aside>
    </div>
  );
}
