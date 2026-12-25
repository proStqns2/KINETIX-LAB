import { LIBRARY, type MechanismDef, type Params } from '@kinetix/domain-kinematics';
import { Badge, Button, Slider } from '@kinetix/ui';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatValue } from '@/lib/format';
import { MechanismSelect, ParameterControls } from '@/shared/mechanism/controls';
import { MechanismPreview, type PreviewView } from '@/shared/mechanism/preview';
import { resolveModel, useLab } from '@/store/lab';
import { buildStudy } from './study';

function StudyWorkspace({ def, params }: { def: MechanismDef; params: Params }) {
  const driver = def.driver(params);
  const [pose, setPose] = useState(driver.min);
  const [view, setView] = useState<PreviewView>('schema');
  const [stepIndex, setStepIndex] = useState(0);
  const problem = def.check(params);
  const q = Math.min(driver.max, Math.max(driver.min, pose));
  const steps = useMemo(() => (problem ? [] : buildStudy(def, params, q)), [def, params, problem, q]);
  const current = steps[stepIndex] ?? steps[0];

  if (problem) {
    return (
      <p role="alert" className="m-4 rounded-md border border-warn p-4 text-warn">
        {problem}
      </p>
    );
  }
  if (!current) return null;

  const go = (index: number) => setStepIndex(Math.max(0, Math.min(steps.length - 1, index)));
  return (
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center justify-between gap-3 border-line border-b px-4 py-3">
        <div className="flex gap-2">
          <Button
            size="sm"
            variant={view === 'schema' ? 'primary' : 'ghost'}
            aria-pressed={view === 'schema'}
            onClick={() => setView('schema')}
          >
            Schéma
          </Button>
          <Button
            size="sm"
            variant={view === 'graphe' ? 'primary' : 'ghost'}
            aria-pressed={view === 'graphe'}
            onClick={() => setView('graphe')}
          >
            Graphe
          </Button>
        </div>
        <span className="text-ink-muted text-sm">
          Étape {stepIndex + 1} sur {steps.length}
        </span>
      </div>
      <MechanismPreview def={def} params={params} q={q} view={view} className="h-auto w-full" />
      <div className="border-line border-t p-4">
        <div className="flex items-center justify-between gap-3 text-sm">
          <label htmlFor="cinematique-pose">Position d’entrée</label>
          <output htmlFor="cinematique-pose" className="font-mono tnum">
            {formatValue(q, driver.unit)}
          </output>
        </div>
        <Slider
          id="cinematique-pose"
          label="Position d’entrée du parcours"
          value={q}
          min={driver.min}
          max={driver.max}
          step={driver.max > driver.min ? (driver.max - driver.min) / 360 : 1}
          valueText={formatValue(q, driver.unit)}
          disabled={driver.max === driver.min}
          onChange={setPose}
        />
      </div>

      <div className="grid gap-5 border-line border-t p-4 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <nav aria-label="Étapes de l’étude">
          <ol className="space-y-1">
            {steps.map((step, index) => (
              <li key={step.id}>
                <button
                  type="button"
                  aria-current={index === stepIndex ? 'step' : undefined}
                  className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-elevated aria-current:bg-elevated aria-current:font-medium"
                  onClick={() => go(index)}
                >
                  <span className="font-mono text-ink-muted tnum">{index + 1}.</span>
                  {step.title}
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <section aria-live="polite" aria-labelledby="study-step-title" className="min-w-0">
          <h2 id="study-step-title" className="font-semibold text-xl">
            {current.title}
          </h2>
          <p className="mt-2 text-ink-muted text-sm">{current.description}</p>
          <dl className="mt-4 divide-y divide-line border-line border-y text-sm">
            {current.facts.map((item) => (
              <div
                key={`${item.label}-${item.value}`}
                className="flex items-baseline justify-between gap-4 py-2"
              >
                <dt className="text-ink-muted">{item.label}</dt>
                <dd className="text-right font-mono tnum">{item.value}</dd>
              </div>
            ))}
          </dl>
          {current.note && <p className="mt-3 text-ink-muted text-sm">{current.note}</p>}
        </section>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-line border-t px-4 py-3">
        <Button size="sm" variant="ghost" disabled={stepIndex === 0} onClick={() => go(stepIndex - 1)}>
          <ArrowLeft size={16} aria-hidden="true" /> Précédent
        </Button>
        {stepIndex < steps.length - 1 ? (
          <Button size="sm" onClick={() => go(stepIndex + 1)}>
            Étape suivante <ArrowRight size={16} aria-hidden="true" />
          </Button>
        ) : (
          <Button size="sm" asChild>
            <Link to="/exports">
              Ouvrir les exports <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}

export default function CinematiquePage() {
  const modelRef = useLab((state) => state.model);
  const open = useLab((state) => state.open);
  const setParam = useLab((state) => state.setParam);
  const { def, params } = useMemo(() => resolveModel(modelRef), [modelRef]);
  const isLibrary = 'spec' in modelRef ? false : LIBRARY.some((item) => item.id === def.id);
  const selectedId = isLibrary ? def.id : (LIBRARY[0]?.id ?? '');

  return (
    <div className="flex flex-col">
      <header className="border-line border-b px-4 py-5 sm:px-6">
        <Badge tone="ok">7 étapes · calcul local</Badge>
        <h1 className="mt-3 font-bold font-wide text-3xl">Cinématique · étude guidée</h1>
        <p className="mt-2 max-w-3xl text-ink-muted">
          Suivez un mécanisme de la pose aux grandeurs, avec les classes, les contacts et la mobilité
          recalculés à chaque étape.
        </p>
        <Button asChild variant="ghost" size="sm" className="mt-3">
          <Link to="/spark">Ouvrir SI-Spark</Link>
        </Button>
      </header>
      <div className="grid flex-1 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <aside
          aria-label="Configuration de l’étude"
          className="border-line border-b p-4 lg:border-r lg:border-b-0"
        >
          <MechanismSelect value={selectedId} onChange={open} />
          <p className="mt-3 text-ink-muted text-sm">{def.summary}</p>
          <div className="mt-5">
            <h2 className="mb-3 font-semibold">Dimensions</h2>
            <ParameterControls def={def} params={params} onChange={setParam} disabled={!isLibrary} />
          </div>
          {!isLibrary && (
            <p className="mt-4 text-warn text-sm">
              Ce modèle vient de l’IA : les paramètres restent ceux de SI-Spark.
            </p>
          )}
        </aside>
        <StudyWorkspace key={def.id} def={def} params={params} />
      </div>
    </div>
  );
}
