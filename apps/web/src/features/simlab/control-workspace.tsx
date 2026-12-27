import { CONTROL_PRESETS, type ControlConfig } from '@kinetix/science-core/control';
import { Badge, Button } from '@kinetix/ui';
import { useEffect, useMemo, useRef, useState } from 'react';
import { LoaderBars, ResultFlash } from '@/shared/motion';
import { frequencyValue, scientific } from '@/shared/science/format';
import { NumberField } from '@/shared/science/number-field';
import { useProject } from '@/store/project';
import { FrequencyCharts, NyquistChart, TimeResponseChart } from './control-charts';
import { useControlAnalysis } from './use-control-analysis';

const CONTROLLER_LABELS: Record<ControlConfig['controller'], string> = {
  none: 'Aucun',
  P: 'P',
  PI: 'PI',
  PD: 'PD',
  PID: 'PID',
};
const INPUT_LABELS: Record<ControlConfig['input'], string> = {
  step: 'Échelon',
  ramp: 'Rampe',
  disturbance: 'Perturbation',
};
type PresetSelection = ControlConfig['system'] | 'custom';

function Metric({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="rounded-md border border-line bg-sunken p-3">
      <dt className="text-ink-muted text-xs">{label}</dt>
      <dd className="mt-1 font-mono text-sm tnum">
        {value}
        {unit && <span className="ml-1 text-ink-muted">{unit}</span>}
      </dd>
    </div>
  );
}

export function ControlWorkspace() {
  const config = useProject((state) => state.project.models.control);
  const setControl = useProject((state) => state.setControl);
  const [customPreset, setCustomPreset] = useState(false);
  const presetId: PresetSelection = customPreset ? 'custom' : config.system;
  const [view, setView] = useState<'time' | 'frequency' | 'compare'>('time');
  const [comparison, setComparison] = useState<ControlConfig | null>(null);
  const analysis = useControlAnalysis(config);
  const [flash, setFlash] = useState(0);
  const previousStatus = useRef<string>('idle');

  // Un éclat de confirmation à chaque fin de simulation : le calcul a bien changé de résultat.
  useEffect(() => {
    if (previousStatus.current === 'loading' && analysis.status === 'ready') setFlash((value) => value + 1);
    previousStatus.current = analysis.status;
  }, [analysis.status]);
  const comparisonAnalysis = useControlAnalysis(comparison ?? config);
  const reference = useMemo(
    () => (comparison ? (comparisonAnalysis.result?.samples ?? undefined) : undefined),
    [comparison, comparisonAnalysis.result],
  );
  const selectedPreset = CONTROL_PRESETS.find((item) => item.id === config.system);

  const update = <K extends keyof ControlConfig>(key: K, value: ControlConfig[K]) => {
    setControl({ ...config, [key]: value });
    setCustomPreset(true);
  };
  const choosePreset = (id: ControlConfig['system']) => {
    const preset = CONTROL_PRESETS.find((item) => item.id === id);
    if (!preset) return;
    setControl({ ...preset.config });
    setCustomPreset(false);
  };
  const storeComparison = () => {
    setComparison({ ...config });
  };

  return (
    <div className="flex flex-col">
      <header className="border-line border-b px-4 py-5 sm:px-6">
        <Badge tone="ok">Actif · simulation RK4 en Web Worker</Badge>
        <h1 className="mt-3 font-bold font-wide text-3xl">SI-SimLab · Automatique et SLCI</h1>
        <p className="mt-2 max-w-3xl text-ink-muted">
          Concevez une boucle fermée pour le système second ordre, choisissez un correcteur et validez le
          comportement temporel et fréquentiel. Chaque simulation est reproductible.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Badge tone="neutral">Correcteur {CONTROLLER_LABELS[config.controller]}</Badge>
          <Button size="sm" variant="ghost" asChild>
            <a href="/tp?tp=tp02">Ouvrir le TP02 · correcteur PID</a>
          </Button>
        </div>
      </header>

      <div className="grid flex-1 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <aside
          aria-label="Réglage du système asservi"
          className="border-line border-b p-4 lg:border-r lg:border-b-0"
        >
          <label htmlFor="control-system" className="font-semibold text-sm">
            Système de la bibliothèque SII
          </label>
          <select
            id="control-system"
            value={presetId}
            onChange={(event) => {
              const value = event.currentTarget.value;
              if (value === 'custom') setCustomPreset(true);
              else choosePreset(value as ControlConfig['system']);
            }}
            className="mt-2 h-11 w-full rounded-md border border-line-strong bg-sunken px-3 text-sm text-ink"
          >
            {CONTROL_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.name}
              </option>
            ))}
            <option value="custom">Réglage personnalisé</option>
          </select>
          <p className="mt-2 font-mono text-xs tnum text-ink-muted">
            {customPreset
              ? 'Paramètres modifiés manuellement.'
              : (selectedPreset?.description ?? 'Paramètres du projet.')}
          </p>

          <div className="mt-5 grid gap-4">
            <div>
              <label htmlFor="controller" className="mb-1 block text-sm text-ink-muted">
                Correcteur
              </label>
              <select
                id="controller"
                value={config.controller}
                onChange={(event) =>
                  update('controller', event.currentTarget.value as ControlConfig['controller'])
                }
                className="h-10 w-full rounded-md border border-line-strong bg-sunken px-3 text-sm text-ink"
              >
                {(Object.keys(CONTROLLER_LABELS) as ControlConfig['controller'][]).map((kind) => (
                  <option key={kind} value={kind}>
                    {CONTROLLER_LABELS[kind]}
                  </option>
                ))}
              </select>
            </div>
            {(config.controller === 'P' ||
              config.controller === 'PI' ||
              config.controller === 'PD' ||
              config.controller === 'PID') && (
              <NumberField
                label="Gain proportionnel Kp"
                value={config.kp}
                onChange={(kp) => update('kp', kp)}
              />
            )}
            {(config.controller === 'PI' || config.controller === 'PID') && (
              <NumberField label="Gain intégral Ki" value={config.ki} onChange={(ki) => update('ki', ki)} />
            )}
            {(config.controller === 'PD' || config.controller === 'PID') && (
              <NumberField label="Gain dérivé Kd" value={config.kd} onChange={(kd) => update('kd', kd)} />
            )}
            <NumberField
              label="Gain de la boucle K"
              value={config.gain}
              min={0.000001}
              onChange={(gain) => update('gain', gain)}
            />
            <NumberField
              label="Pulsation propre ω₀"
              value={config.omega0}
              min={0.000001}
              onChange={(omega0) => update('omega0', omega0)}
              unit="rad/s"
            />
            <NumberField
              label="Amortissement ζ"
              value={config.damping}
              min={0}
              onChange={(damping) => update('damping', damping)}
            />
            <div>
              <label htmlFor="control-input" className="mb-1 block text-sm text-ink-muted">
                Entrée
              </label>
              <select
                id="control-input"
                value={config.input}
                onChange={(event) => update('input', event.currentTarget.value as ControlConfig['input'])}
                className="h-10 w-full rounded-md border border-line-strong bg-sunken px-3 text-sm text-ink"
              >
                {(Object.keys(INPUT_LABELS) as ControlConfig['input'][]).map((kind) => (
                  <option key={kind} value={kind}>
                    {INPUT_LABELS[kind]}
                  </option>
                ))}
              </select>
            </div>
            <NumberField
              label="Pas de temps"
              value={config.dt}
              min={0.001}
              max={1}
              onChange={(dt) => update('dt', dt)}
              unit="s"
            />
            <NumberField
              label="Durée"
              value={config.duration}
              min={0.01}
              max={30}
              onChange={(duration) => update('duration', duration)}
              unit="s"
            />
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button size="sm" onClick={storeComparison} disabled={analysis.status !== 'ready'}>
              Mémoriser pour comparaison
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setComparison(null)} disabled={!comparison}>
              Effacer la référence
            </Button>
          </div>
          <Button
            size="sm"
            variant="ghost"
            className="mt-2"
            onClick={() => choosePreset(presetId === 'custom' ? 'second-order' : presetId)}
          >
            Réinitialiser le preset
          </Button>
          {analysis.error && (
            <p role="alert" className="mt-3 rounded-md border border-danger p-3 text-danger text-sm">
              {analysis.error}
            </p>
          )}
        </aside>

        <main className="min-w-0 p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav
              aria-label="Vues de simulation"
              className="flex flex-wrap gap-1 rounded-md border border-line bg-sunken p-1"
            >
              {(
                [
                  ['time', 'Temporel'],
                  ['frequency', 'Bode & Nyquist'],
                  ['compare', 'Comparateur'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={view === id}
                  onClick={() => setView(id)}
                  className={`rounded px-3 py-1.5 text-sm ${view === id ? 'bg-surface text-ink' : 'text-ink-muted'}`}
                >
                  {label}
                </button>
              ))}
            </nav>
            {analysis.status === 'loading' && (
              <p role="status" className="flex items-center gap-2 text-ink-muted text-sm">
                <LoaderBars label="Calcul en cours" />
                Calcul RK4 en cours…
              </p>
            )}
            {analysis.status === 'ready' && <Badge tone="ok">Simulation terminée</Badge>}
          </div>

          {analysis.result && analysis.status === 'ready' && (
            <>
              <ResultFlash token={flash} className="rounded-md" />
              <dl className="relative mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <Metric label="Valeur finale" value={scientific(analysis.result.metrics.finalValue)} />
                <Metric
                  label="Temps de montée 5 %"
                  value={scientific(analysis.result.metrics.riseTime5Pct)}
                  unit="s"
                />
                <Metric
                  label="Dépassement"
                  value={scientific(analysis.result.metrics.overshootPct)}
                  unit="%"
                />
                <Metric
                  label="Erreur statique"
                  value={scientific(analysis.result.metrics.steadyStateError)}
                />
              </dl>
              <dl className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <Metric
                  label="Pulsation de coupure −3 dB"
                  value={frequencyValue(analysis.result.margins.cutoffOmega)}
                />
                <Metric
                  label="Croisement 0 dB · boucle ouverte"
                  value={frequencyValue(analysis.result.margins.gainCrossingOmega)}
                />
                <Metric
                  label="Marge de phase · boucle ouverte"
                  value={scientific(analysis.result.margins.phaseMarginDeg)}
                  unit="°"
                />
                <Metric
                  label="Marge de gain · boucle ouverte"
                  value={scientific(analysis.result.margins.gainMarginDb)}
                  unit="dB"
                />
              </dl>

              <section aria-label="Affichage de la réponse" className="mt-5">
                {view === 'time' && (
                  <TimeResponseChart current={analysis.result.samples} reference={reference} />
                )}
                {view === 'frequency' && (
                  <div className="grid gap-4 xl:grid-cols-3">
                    <div className="xl:col-span-2">
                      <FrequencyCharts analysis={analysis.result} />
                    </div>
                    <NyquistChart analysis={analysis.result} />
                  </div>
                )}
                {view === 'compare' && (
                  <div>
                    {comparison && comparisonAnalysis.result ? (
                      <>
                        <p className="mb-3 text-sm text-ink-muted">
                          La référence mémorisée est comparée au réglage courant sur la même échelle de temps.
                        </p>
                        <TimeResponseChart
                          current={analysis.result.samples}
                          reference={comparisonAnalysis.result.samples}
                        />
                      </>
                    ) : (
                      <p className="rounded-md border border-line bg-sunken p-6 text-ink-muted text-sm">
                        Mémorisez un premier réglage pour activer le comparateur.
                      </p>
                    )}
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
