import {
  type CatalogEntry,
  findTemplate,
  importN8n,
  isN8nWorkflow,
  N8N_TEMPLATES,
  TEMPLATES,
  Workflow,
} from '@kinetix/agents-core';
import { Button, cn, Dialog } from '@kinetix/ui';
import { Download, Plus, Redo2, Undo2, Upload } from 'lucide-react';
import { type ChangeEvent, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useStore } from 'zustand';
import { download } from '@/lib/download';
import { MEDIA } from '@/lib/media';
import { useNavigate, useSearch } from '@/navigation';
import { PageBackdrop } from '@/shared/page-backdrop';
import { useLab } from '@/store/lab';
import type { CanvasHandle } from './canvas';
import { addNode } from './graph';
import { About, Inspector } from './inspector';
import { ReferenceNav } from './reference';
import { RunBar } from './run-bar';
import { SidePanel } from './side-panel';
import { useRun } from './use-run';

const Canvas = lazy(() => import('./canvas'));
const MAX_IMPORT = 1_000_000;

const EXAMPLES = [...TEMPLATES, ...N8N_TEMPLATES];
/** Seuls les exemples ont une adresse ; un workflow importé vit dans le navigateur. */
const addressOf = (id: string | undefined): { id?: string } =>
  id && EXAMPLES.some((w) => w.id === id) ? { id } : {};

/** Le workflow enregistré, ou celui de l'adresse à l'arrivée. L'adresse n'agit qu'une fois. */
function useDocument(): Workflow {
  const { id } = useSearch({ from: '/system-design/modeling-agents' });
  const stored = useLab((s) => s.workflow);
  const setWorkflow = useLab((s) => s.setWorkflow);
  const [opened, setOpened] = useState<string>();
  const requested = EXAMPLES.find((w) => w.id === id);
  const arriving = requested !== undefined && opened !== requested.id && stored?.id !== requested.id;
  const fallback = requested ?? (findTemplate('mobilite') as Workflow);
  useEffect(() => {
    setOpened(requested?.id);
    if (arriving || !stored) setWorkflow(fallback);
  }, [requested, arriving, stored, fallback, setWorkflow]);
  return arriving || !stored ? fallback : stored;
}

export default function WorkflowPage() {
  const workflow = useDocument();
  const setWorkflow = useLab((s) => s.setWorkflow);
  const notify = useLab((s) => s.notify);
  const navigate = useNavigate({ from: '/system-design/modeling-agents' });
  const { undo, redo, pastStates, futureStates } = useStore(useLab.temporal);
  // Le premier état du journal est l'absence de workflow, avant tout chargement.
  const canUndo = pastStates.some((s) => s.workflow);
  const canRedo = futureStates.length > 0;
  const execution = useRun(workflow);
  const { reset } = execution;
  const [selected, setSelected] = useState<string | null>(null);
  const [panel, setPanel] = useState(false);
  const canvas = useRef<CanvasHandle>(null);
  const file = useRef<HTMLInputElement>(null);

  const change = useCallback(
    (next: Workflow) => {
      setWorkflow(next);
      reset();
    },
    [setWorkflow, reset],
  );
  /** Annuler peut ramener un autre workflow : l'adresse et les résultats doivent suivre. */
  const travel = useCallback(
    (direction: 'undo' | 'redo') => {
      if (direction === 'undo' ? !canUndo : !canRedo) return;
      if (direction === 'undo') undo();
      else redo();
      reset();
      void navigate({ search: addressOf(useLab.getState().workflow?.id), replace: true });
    },
    [canUndo, canRedo, undo, redo, reset, navigate],
  );
  const open = (next: Workflow) => {
    change(next);
    setSelected(null);
    setPanel(false);
    void navigate({ search: addressOf(next.id), replace: true });
  };
  const add = (entry: CatalogEntry) => {
    // Canevas encore en chargement : le nœud se place sous les autres.
    const below = { x: 0, y: Math.max(0, ...workflow.nodes.map((n) => n.position.y)) + 140 };
    const { x, y } = canvas.current?.dropPoint() ?? below;
    const shift = (workflow.nodes.length % 5) * 26;
    change(addNode(workflow, entry, { x: Math.round(x + shift), y: Math.round(y + shift) }));
    setPanel(false);
  };
  const importFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const chosen = e.target.files?.[0];
    e.target.value = '';
    if (!chosen) return;
    try {
      if (chosen.size > MAX_IMPORT) throw new Error('fichier de plus de 1 Mo.');
      const json: unknown = JSON.parse(await chosen.text());
      const own = Workflow.safeParse(json);
      if (!own.success && !isN8nWorkflow(json))
        throw new Error("ce n'est ni un workflow KINETIX LAB ni un export n8n.");
      const next = own.success ? own.data : importN8n(json);
      change(next);
      setSelected(null);
      void navigate({ search: addressOf(next.id), replace: true });
      notify(own.success ? `« ${next.name} » importé.` : `« ${next.name} » importé en lecture seule.`);
    } catch (error) {
      notify(
        `Import refusé : ${error instanceof SyntaxError ? "le fichier n'est pas du JSON." : (error as Error).message}`,
        'danger',
      );
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && e.target.closest('input, textarea');
      if (typing || !(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (key === 'z' || key === 'y') {
        e.preventDefault();
        travel(key === 'y' || e.shiftKey ? 'redo' : 'undo');
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [travel]);

  const inspected = workflow.nodes.find((n) => n.id === selected);
  const side = <SidePanel current={workflow.id} onOpen={open} onAdd={add} />;
  return (
    <div
      className={cn(
        'relative isolate flex flex-col lg:grid lg:h-[calc(100dvh-3.5rem)]',
        inspected ? 'lg:grid-cols-[15.5rem_minmax(0,1fr)_20rem]' : 'lg:grid-cols-[15.5rem_minmax(0,1fr)]',
      )}
    >
      <PageBackdrop image={MEDIA.workflowBackground} className="page-backdrop-visible" priority />
      <aside
        aria-label="Workflows et nœuds"
        className="relative z-10 overflow-y-auto border-line border-r bg-canvas/60 max-lg:hidden"
      >
        {side}
      </aside>
      <section aria-label="Éditeur" className="relative z-10 flex min-h-0 min-w-0 flex-col bg-canvas/45">
        <ReferenceNav />
        <div className="flex flex-wrap items-center gap-1 border-line border-b bg-canvas/80 px-4 py-2">
          <h1 className="mr-auto font-semibold text-lg">{workflow.name}</h1>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Choisir un workflow ou ajouter un nœud"
            className="lg:hidden"
            onClick={() => setPanel(true)}
          >
            <Plus size={18} aria-hidden="true" />
          </Button>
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
          <Button
            variant="ghost"
            size="icon"
            aria-label="Importer un fichier JSON"
            title="Importer (KINETIX LAB ou n8n)"
            onClick={() => file.current?.click()}
          >
            <Upload size={18} aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Exporter en JSON"
            title="Exporter en JSON"
            onClick={() => {
              download(JSON.stringify(workflow, null, 2), `${workflow.id}.json`, 'application/json');
              notify('Workflow exporté.');
            }}
          >
            <Download size={18} aria-hidden="true" />
          </Button>
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            aria-label="Fichier de workflow"
            className="hidden"
            onChange={importFile}
          />
          <About workflow={workflow} />
        </div>
        <div className="h-[56dvh] min-h-80 bg-canvas/90 lg:h-auto lg:flex-1">
          <Suspense fallback={<p className="p-4 text-ink-muted text-sm">Chargement du canevas…</p>}>
            <Canvas
              ref={canvas}
              workflow={workflow}
              selected={selected}
              status={execution.status}
              onChange={change}
              onSelect={setSelected}
              onRejected={() => notify('Ces deux ports ne vont pas ensemble.', 'danger')}
            />
          </Suspense>
        </div>
        <RunBar
          busy={execution.busy}
          problems={execution.problems}
          run={execution.run}
          failure={execution.failure}
          onRun={execution.start}
        />
      </section>
      {inspected && (
        <aside
          aria-label="Inspecteur"
          className="relative overflow-y-auto border-line bg-canvas/70 max-lg:border-t lg:border-l"
        >
          <Inspector node={inspected} steps={execution.steps} onClose={() => setSelected(null)} />
        </aside>
      )}
      <Dialog open={panel} onOpenChange={setPanel} title="Workflows et nœuds" layout="side">
        {side}
      </Dialog>
    </div>
  );
}
