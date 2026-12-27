import { findMechanism } from '@kinetix/domain-kinematics';
import { Badge, Button } from '@kinetix/ui';
import { Redo2, Undo2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from 'zustand';
import { askDiagnostic } from '@/lib/diagnostic-api';
import { download } from '@/lib/download';
import { formatTime } from '@/lib/format';
import { MEDIA } from '@/lib/media';
import { Link, useNavigate, useSearch } from '@/navigation';
import { PageBackdrop } from '@/shared/page-backdrop';
import {
  autoCorrectProject,
  diagnoseProject,
  type ProjectCheck,
  type ProjectDiagnostic,
} from '@/shared/project/diagnostics';
import {
  SCIENCE_PRECISIONS,
  type SciencePrecision,
  serializeKinetixProject,
  type WorkflowStep,
} from '@/shared/project/model';
import { decodeSharedProject, diffProjects, sharedProjectPath } from '@/shared/project/share';
import { useProject } from '@/store/project';

const STEPS: readonly { id: WorkflowStep; label: string; path: string; description: string }[] = [
  { id: 'specifier', label: 'Spécifier', path: '/spark', description: 'Énoncé et dimensions du mécanisme.' },
  {
    id: 'modeliser',
    label: 'Modéliser',
    path: '/sysml',
    description: 'Exigences, blocs et relations SysML/UML.',
  },
  {
    id: 'construire',
    label: 'Construire 3D',
    path: '/opencad',
    description: 'Pièces, sources et modèle CAO.',
  },
  { id: 'asservir', label: 'Asservir', path: '/simlab', description: 'SLCI, correcteur et simulation.' },
  { id: 'valider', label: 'Valider', path: '/exports', description: 'Mesures, diagnostics et exports.' },
];

export default function WorkbenchPage() {
  const project = useProject((state) => state.project);
  const setProject = useProject((state) => state.setProject);
  const importProject = useProject((state) => state.importProject);
  const updateMetadata = useProject((state) => state.updateMetadata);
  const setPrecision = useProject((state) => state.setPrecision);
  const setMode = useProject((state) => state.setMode);
  const setWorkflowStep = useProject((state) => state.setWorkflowStep);
  const addSnapshot = useProject((state) => state.addSnapshot);
  const restoreSnapshot = useProject((state) => state.restoreSnapshot);
  const removeSnapshot = useProject((state) => state.removeSnapshot);
  const { undo, redo, pastStates, futureStates } = useStore(useProject.temporal);
  const search = useSearch({ from: '/workbench' });
  const navigate = useNavigate({ from: '/workbench' });
  const fileInput = useRef<HTMLInputElement>(null);
  const [snapshotName, setSnapshotName] = useState('');
  const [leftId, setLeftId] = useState('');
  const [rightId, setRightId] = useState('');
  const [notice, setNotice] = useState<{ text: string; tone: 'ok' | 'danger' } | null>(null);
  const [shareUrl, setShareUrl] = useState('');
  const [diagnostic, setDiagnostic] = useState<ProjectDiagnostic | null>(null);
  const [aiEnabled, setAiEnabled] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiMessage, setAiMessage] = useState<string | null>(null);
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);

  useEffect(() => {
    if (!search.project) return;
    try {
      importProject(decodeSharedProject(search.project));
      setNotice({ text: 'Projet partagé importé dans le document local.', tone: 'ok' });
    } catch (cause) {
      setNotice({ text: cause instanceof Error ? cause.message : String(cause), tone: 'danger' });
    }
    void navigate({ search: {}, replace: true, resetScroll: false });
  }, [search.project, navigate, importProject]);

  const left =
    project.snapshots.find((item) => item.id === leftId) ??
    project.snapshots.at(-2) ??
    project.snapshots.at(-1);
  const right = project.snapshots.find((item) => item.id === rightId) ?? project.snapshots.at(-1);
  const diff = useMemo(() => (left && right ? diffProjects(left.data, right.data) : []), [left, right]);
  const mechanism = useMemo(() => {
    const model = project.models.mechanism;
    if ('spec' in model) return model.spec.name;
    return findMechanism(model.id)?.name ?? model.id;
  }, [project.models.mechanism]);

  const importFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      importProject(await file.text());
      setNotice({ text: `${file.name} importé et validé.`, tone: 'ok' });
    } catch (cause) {
      setNotice({ text: cause instanceof Error ? cause.message : String(cause), tone: 'danger' });
    } finally {
      if (fileInput.current) fileInput.current.value = '';
    }
  };
  const exportFile = () => {
    download(serializeKinetixProject(project), 'projet.kinetix.json', 'application/json');
    setNotice({ text: 'Document .kinetix.json exporté.', tone: 'ok' });
  };
  const share = async () => {
    const url = new URL(sharedProjectPath(project), window.location.origin).href;
    setShareUrl(url);
    try {
      await navigator.clipboard.writeText(url);
      setNotice({ text: 'Lien de partage copié.', tone: 'ok' });
    } catch {
      setNotice({ text: 'Copie automatique indisponible ; copiez le lien affiché.', tone: 'danger' });
    }
  };
  const snapshot = () => {
    try {
      const id = addSnapshot(snapshotName);
      setLeftId(id);
      setRightId(id);
      setSnapshotName('');
      setNotice({ text: 'Snapshot nommé créé.', tone: 'ok' });
    } catch (cause) {
      setNotice({ text: cause instanceof Error ? cause.message : String(cause), tone: 'danger' });
    }
  };
  const correct = () => {
    const result = autoCorrectProject(project);
    if (result.corrections.length) setProject(result.project);
    setDiagnostic(diagnoseProject(result.project));
    setNotice({
      text: result.corrections.length
        ? result.corrections.join(' ')
        : 'Aucun correctif déterministe nécessaire.',
      tone: 'ok',
    });
  };
  const analyse = async () => {
    const local = diagnoseProject(project);
    setDiagnostic(local);
    setAiMessage(null);
    setAiSuggestions([]);
    if (!aiEnabled) {
      setNotice({ text: 'Diagnostic déterministe terminé, sans appel IA.', tone: 'ok' });
      return;
    }
    setAiBusy(true);
    const response = await askDiagnostic({
      prompt:
        'Relis ce diagnostic Kinetix et propose des corrections vérifiables, sans modifier les valeurs.',
      context: local.checks
        .map((item: ProjectCheck) => `${item.id} [${item.severity}] ${item.title}: ${item.detail}`)
        .join('\n')
        .slice(0, 4000),
    });
    setAiBusy(false);
    if (response.ok) {
      setAiMessage(response.message);
      setAiSuggestions(response.suggestions);
      setNotice({
        text: `Analyse IA reçue en ${response.latencyMs} ms ; à relire avant application.`,
        tone: 'ok',
      });
    } else {
      setAiMessage(response.message);
      setNotice({
        text: `IA indisponible ; le diagnostic local reste affiché. ${response.message}`,
        tone: 'danger',
      });
    }
  };

  return (
    <div className="relative isolate flex min-h-full flex-1 flex-col">
      <PageBackdrop image={MEDIA.projectBackground} className="page-backdrop-visible" priority />
      <div className="relative z-10 mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        <header className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-line bg-canvas/45 p-4 backdrop-blur-sm">
          <div>
            <div className="flex flex-wrap gap-2">
              <Badge tone="ok">Work &amp; Build</Badge>
              <Badge tone="neutral">Pro Max · local d’abord</Badge>
            </div>
            <h1 className="mt-3 font-bold font-wide text-3xl">Votre système, du spécifié au validé</h1>
            <p className="mt-2 max-w-3xl text-ink-muted">
              Un seul KinetixProject relie les laboratoires. Chaque modification est persistée, partageable et
              annulable.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="ghost"
              aria-label="Annuler le projet"
              title="Annuler (Ctrl Z)"
              disabled={pastStates.length === 0}
              onClick={() => undo()}
            >
              <Undo2 size={16} aria-hidden="true" />
              Annuler
            </Button>
            <Button
              size="sm"
              variant="ghost"
              aria-label="Rétablir le projet"
              title="Rétablir (Ctrl Y)"
              disabled={futureStates.length === 0}
              onClick={() => redo()}
            >
              <Redo2 size={16} aria-hidden="true" />
              Rétablir
            </Button>
          </div>
        </header>

        <section
          aria-labelledby="workflow-title"
          className="mt-6 rounded-lg border border-line bg-surface/90 p-4 backdrop-blur-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="workflow-title" className="font-semibold text-xl">
              Workflow cliquable
            </h2>
            <Badge tone="accent">
              Étape : {STEPS.find((step) => step.id === project.workflowStep)?.label}
            </Badge>
          </div>
          <ol className="mt-4 grid gap-3 md:grid-cols-5">
            {STEPS.map((step, index) => (
              <li key={step.id}>
                <Link
                  to={step.path}
                  search={step.id === 'asservir' ? { vue: 'automatique' as const } : undefined}
                  onClick={() => setWorkflowStep(step.id)}
                  className={`block h-full rounded-md border p-3 transition-colors ${project.workflowStep === step.id ? 'border-accent bg-elevated' : 'border-line hover:bg-sunken'}`}
                >
                  <span className="font-mono text-ink-faint text-xs">0{index + 1}</span>
                  <span className="mt-1 block font-semibold">{step.label}</span>
                  <span className="mt-1 block text-ink-muted text-xs">{step.description}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(20rem,0.9fr)]">
          <section aria-labelledby="project-title" className="rounded-lg border border-line bg-surface p-5">
            <h2 id="project-title" className="font-semibold text-xl">
              Projet et unités
            </h2>
            <label className="mt-4 block text-sm">
              Titre du système
              <input
                value={project.metadata.title}
                aria-label="Titre du KinetixProject"
                onChange={(event) => updateMetadata({ title: event.currentTarget.value })}
                className="mt-1 h-11 w-full rounded-md border border-line-strong bg-sunken px-3 text-ink"
              />
            </label>
            <label className="mt-3 block text-sm">
              Description
              <textarea
                value={project.metadata.description}
                aria-label="Description du KinetixProject"
                rows={3}
                onChange={(event) => updateMetadata({ description: event.currentTarget.value })}
                className="mt-1 w-full rounded-md border border-line-strong bg-sunken p-3 text-ink"
              />
            </label>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-sm">
                Précision
                <select
                  value={project.precision}
                  onChange={(event) => setPrecision(Number(event.currentTarget.value) as SciencePrecision)}
                  className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-3 text-ink"
                >
                  {SCIENCE_PRECISIONS.map((value) => (
                    <option key={value} value={value}>
                      {value} chiffres
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm">
                Mode
                <select
                  value={project.mode}
                  onChange={(event) => setMode(event.currentTarget.value as typeof project.mode)}
                  className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-3 text-ink"
                >
                  <option value="etudiant">Étudiant</option>
                  <option value="ingenieur">Ingénieur</option>
                </select>
              </label>
            </div>
            <dl className="mt-4 grid grid-cols-3 gap-2 text-xs sm:grid-cols-6">
              {Object.entries(project.units).map(([quantity, unit]) => (
                <div key={quantity} className="rounded-md bg-sunken p-2">
                  <dt className="text-ink-muted">{quantity}</dt>
                  <dd className="mt-1 font-mono">{unit}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-ink-muted text-xs">
              Mis à jour {formatTime(project.metadata.updatedAt)} · {project.snapshots.length} snapshot(s)
            </p>
          </section>

          <section aria-labelledby="models-title" className="rounded-lg border border-line bg-surface p-5">
            <h2 id="models-title" className="font-semibold text-xl">
              Modèles interconnectés
            </h2>
            <ul className="mt-4 space-y-2 text-sm">
              <li className="flex items-center justify-between gap-3">
                <span>Mécanique · {mechanism}</span>
                <Button size="sm" variant="ghost" asChild>
                  <Link to="/liaisons">Ouvrir</Link>
                </Button>
              </li>
              <li className="flex items-center justify-between gap-3">
                <span>SysML/UML · {project.models.sysml.nodes.length} nœuds</span>
                <Button size="sm" variant="ghost" asChild>
                  <Link to="/sysml">Ouvrir</Link>
                </Button>
              </li>
              <li className="flex items-center justify-between gap-3">
                <span>CAO · {project.models.cad.parts.length} pièces</span>
                <Button size="sm" variant="ghost" asChild>
                  <Link to="/opencad">Ouvrir</Link>
                </Button>
              </li>
              <li className="flex items-center justify-between gap-3">
                <span>Circuit · {project.models.circuit.kind}</span>
                <Button size="sm" variant="ghost" asChild>
                  <Link to="/elec-lab">Ouvrir</Link>
                </Button>
              </li>
              <li className="flex items-center justify-between gap-3">
                <span>SLCI · {project.models.control.system}</span>
                <Button size="sm" variant="ghost" asChild>
                  <Link to="/simlab" search={{ vue: 'automatique' }}>
                    Ouvrir
                  </Link>
                </Button>
              </li>
              <li className="flex items-center justify-between gap-3">
                <span>TP · {project.models.tp.id}</span>
                <Button size="sm" variant="ghost" asChild>
                  <Link to="/tp">Ouvrir</Link>
                </Button>
              </li>
            </ul>
            <p className="mt-4 text-ink-muted text-xs">
              {Object.keys(project.models.jointSets).length} ensemble(s) de liaisons édités · les adaptateurs
              des ateliers sont synchronisés.
            </p>
          </section>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section aria-labelledby="files-title" className="rounded-lg border border-line bg-surface p-5">
            <h2 id="files-title" className="font-semibold text-xl">
              Fichiers et partage
            </h2>
            <p className="mt-2 text-ink-muted text-sm">
              Format ouvert `.kinetix.json`, validation Zod à l’import et lien URL sans clé API.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" onClick={exportFile}>
                Exporter .kinetix.json
              </Button>
              <Button size="sm" variant="ghost" onClick={() => fileInput.current?.click()}>
                Importer un fichier
              </Button>
              <Button size="sm" variant="ghost" onClick={() => void share()}>
                Créer le lien partagé
              </Button>
              <input
                ref={fileInput}
                type="file"
                accept=".kinetix.json,application/json"
                className="hidden"
                aria-label="Importer un KinetixProject"
                onChange={(event) => void importFile(event.currentTarget.files?.[0])}
              />
            </div>
            {shareUrl && (
              <label className="mt-4 block text-sm">
                Lien de partage
                <input
                  readOnly
                  value={shareUrl}
                  aria-label="Lien de partage du projet"
                  onFocus={(event) => event.currentTarget.select()}
                  className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-3 font-mono text-xs"
                />
              </label>
            )}
          </section>

          <section aria-labelledby="snapshots-title" className="rounded-lg border border-line bg-surface p-5">
            <h2 id="snapshots-title" className="font-semibold text-xl">
              Snapshots et Diff
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              <input
                value={snapshotName}
                onChange={(event) => setSnapshotName(event.currentTarget.value)}
                placeholder="Ex. Avant asservissement"
                aria-label="Nom du snapshot"
                className="h-10 min-w-0 flex-1 rounded-md border border-line-strong bg-sunken px-3 text-ink"
              />
              <Button size="sm" onClick={snapshot}>
                Créer un snapshot
              </Button>
            </div>
            {project.snapshots.length > 0 && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="text-sm">
                  Snapshot A
                  <select
                    value={left?.id ?? ''}
                    onChange={(event) => setLeftId(event.currentTarget.value)}
                    className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-3 text-ink"
                  >
                    {project.snapshots.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm">
                  Snapshot B
                  <select
                    value={right?.id ?? ''}
                    onChange={(event) => setRightId(event.currentTarget.value)}
                    className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-3 text-ink"
                  >
                    {project.snapshots.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
            {left && right && (
              <div className="mt-4">
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="ghost" onClick={() => restoreSnapshot(left.id)}>
                    Restaurer A
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => restoreSnapshot(right.id)}>
                    Restaurer B
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => removeSnapshot(left.id)}>
                    Supprimer A
                  </Button>
                </div>
                {diff.length === 0 ? (
                  <p role="status" className="mt-3 text-ink-muted text-sm">
                    Aucune différence entre ces snapshots.
                  </p>
                ) : (
                  <div className="mt-3 max-h-72 overflow-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <caption className="sr-only">Différence entre les snapshots</caption>
                      <thead>
                        <tr className="border-line border-b">
                          <th className="p-2">Chemin</th>
                          <th className="p-2">A</th>
                          <th className="p-2">B</th>
                        </tr>
                      </thead>
                      <tbody>
                        {diff.map((entry) => (
                          <tr key={entry.path} className="border-line border-b">
                            <td className="p-2 font-mono">{entry.path}</td>
                            <td className="p-2">{entry.before}</td>
                            <td className="p-2">{entry.after}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        <section
          aria-labelledby="diagnostic-title"
          className="mt-6 rounded-lg border border-line bg-surface p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="diagnostic-title" className="font-semibold text-xl">
                Diagnostic déterministe · Pro Max
              </h2>
              <p className="mt-1 text-ink-muted text-sm">
                Contrôles locaux reproductibles ; auto-correction bornée et explicative. IA uniquement si vous
                l activez.
              </p>
            </div>
            <Badge tone="neutral">≤ 5 s si IA</Badge>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button size="sm" onClick={() => void analyse()} disabled={aiBusy}>
              {aiBusy ? 'Analyse IA en cours…' : 'Analyser le projet'}
            </Button>
            <Button size="sm" variant="secondary" onClick={correct}>
              Auto-corriger les missions
            </Button>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={aiEnabled}
                onChange={(event) => setAiEnabled(event.currentTarget.checked)}
                className="size-4 accent-accent"
              />
              IA optionnelle via le serveur
            </label>
          </div>
          {diagnostic && (
            <div className="mt-4">
              <p role="status" className={diagnostic.valid ? 'text-ok' : 'text-warn'}>
                {diagnostic.valid
                  ? 'Aucun erreur bloquante.'
                  : `${diagnostic.errors} erreur(s) bloquante(s) · ${diagnostic.warnings} avertissement(s).`}
              </p>
              <ul className="mt-3 grid gap-2 md:grid-cols-2">
                {diagnostic.checks.map((item) => (
                  <li key={item.id} className="rounded-md border border-line p-3 text-sm">
                    <div className="flex items-center gap-2">
                      <Badge
                        tone={item.severity === 'ok' ? 'ok' : item.severity === 'warning' ? 'warn' : 'danger'}
                      >
                        {item.severity}
                      </Badge>
                      <strong>{item.title}</strong>
                    </div>
                    <p className="mt-1 text-ink-muted text-xs">{item.detail}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {aiMessage && (
            <div className="mt-4 rounded-md bg-sunken p-3 text-sm">
              <strong>Relecture IA :</strong> {aiMessage}
              {aiSuggestions.length > 0 && (
                <ul className="mt-2 list-disc pl-5">
                  {aiSuggestions.map((suggestion) => (
                    <li key={suggestion}>{suggestion}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
        {notice && (
          <p
            role={notice.tone === 'danger' ? 'alert' : 'status'}
            className={`mt-4 rounded-md border p-3 text-sm ${notice.tone === 'danger' ? 'border-danger text-danger' : 'border-ok text-ok'}`}
          >
            {notice.text}
          </p>
        )}
      </div>
    </div>
  );
}
