import {
  analyseCircuit,
  CIRCUIT_PRESETS,
  type CircuitSpec,
  DEFAULT_CIRCUIT,
} from '@kinetix/science-core/circuits';
import { Badge, Button } from '@kinetix/ui';
import { useEffect, useMemo, useState } from 'react';
import { useSearch } from '@/navigation';
import { complexValue, frequencyValue, scientific } from '@/shared/science/format';
import { NumberField } from '@/shared/science/number-field';
import { SvgPlot } from '@/shared/science/svg-plot';
import { useProject } from '@/store/project';
import { CircuitSchematic } from './schematic';

function Result({ label, value, unit }: { label: string; value: string; unit?: string }) {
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

export default function ElecLabPage() {
  const search = useSearch({ from: '/elec-lab' });
  const initialPreset =
    CIRCUIT_PRESETS.find((item) => item.id === search.circuit) ??
    CIRCUIT_PRESETS.find((item) => item.id === DEFAULT_CIRCUIT.kind) ??
    CIRCUIT_PRESETS[0];
  if (!initialPreset) throw new Error('Le catalogue de circuits est vide.');
  const [selectedId, setSelectedId] = useState<string>(initialPreset.id);
  const spec = useProject((state) => state.project.models.circuit);
  const setCircuit = useProject((state) => state.setCircuit);
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => {
    const preset = CIRCUIT_PRESETS.find((item) => item.id === search.circuit);
    if (!preset) return;
    setSelectedId(preset.id);
    setCircuit({ ...preset.spec });
    setNotice(null);
  }, [search.circuit, setCircuit]);
  const analysis = useMemo(() => {
    try {
      return { result: analyseCircuit(spec), error: null };
    } catch (cause) {
      return { result: null, error: cause instanceof Error ? cause.message : String(cause) };
    }
  }, [spec]);
  const result = analysis.result;
  const update = (patch: Partial<CircuitSpec>) => {
    setCircuit({ ...spec, ...patch });
    setNotice(null);
  };
  const choose = (id: string) => {
    const preset = CIRCUIT_PRESETS.find((item) => item.id === id);
    if (!preset) {
      setNotice('Ce circuit n’existe pas dans le catalogue.');
      return;
    }
    setSelectedId(id);
    setCircuit({ ...preset.spec });
    setNotice(`${preset.name} chargé.`);
  };
  const hasInductance = spec.kind.startsWith('rl') || spec.kind.startsWith('rlc');
  const hasCapacitance = spec.kind.startsWith('rc') || spec.kind.startsWith('rlc');

  return (
    <div className="flex flex-col">
      <header className="border-line border-b px-4 py-5 sm:px-6">
        <Badge tone="ok">Actif · calcul local déterministe</Badge>
        <h1 className="mt-3 font-bold font-wide text-3xl">Circuit Lab · paillasse électrique</h1>
        <p className="mt-2 max-w-3xl text-ink-muted">
          Analysez des dipôles linéaires en régime sinusoïdal forcé. Les impédances, les équivalents et les
          puissances sont recalculés à chaque paramètre, sans appel réseau.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="ghost" asChild>
            <a href="/tp?tp=tp03">Ouvrir le TP03 · filtre RLC</a>
          </Button>
        </div>
      </header>

      <div className="grid flex-1 lg:grid-cols-[19rem_minmax(0,1fr)]">
        <aside
          id="circuit-parameters"
          aria-label="Paramètres du circuit"
          className="border-line border-b p-4 lg:border-r lg:border-b-0"
        >
          <label htmlFor="circuit-preset" className="font-semibold text-sm">
            Circuit de référence
          </label>
          <select
            id="circuit-preset"
            value={selectedId}
            onChange={(event) => choose(event.currentTarget.value)}
            className="mt-2 h-11 w-full rounded-md border border-line-strong bg-sunken px-3 text-sm text-ink"
          >
            {CIRCUIT_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.name}
              </option>
            ))}
          </select>
          <div className="mt-5 grid gap-4">
            <NumberField
              label="Tension efficace"
              value={spec.voltage}
              min={0}
              onChange={(voltage) => update({ voltage })}
              unit="V"
            />
            <NumberField
              label={spec.kind === 'divider' ? 'Résistance R1' : 'Résistance R'}
              value={spec.resistance}
              min={0.000001}
              onChange={(resistance) => update({ resistance })}
              unit="Ω"
            />
            {spec.kind === 'divider' && (
              <NumberField
                label="Résistance R2"
                value={spec.resistance2 ?? spec.resistance}
                min={0.000001}
                onChange={(resistance2) => update({ resistance2 })}
                unit="Ω"
              />
            )}
            {hasInductance && (
              <NumberField
                label="Inductance L"
                value={spec.inductance ?? 0}
                min={0}
                onChange={(inductance) => update({ inductance })}
                unit="H"
              />
            )}
            {hasCapacitance && (
              <NumberField
                label="Capacitance C"
                value={spec.capacitance ?? 0}
                min={0}
                onChange={(capacitance) => update({ capacitance })}
                unit="F"
              />
            )}
            <NumberField
              label="Fréquence"
              value={spec.frequency}
              min={0.000001}
              onChange={(frequency) => update({ frequency })}
              unit="Hz"
            />
          </div>
          <Button size="sm" variant="ghost" className="mt-5" onClick={() => choose(selectedId)}>
            Réinitialiser le preset
          </Button>
          {notice && (
            <p role="status" className="mt-3 text-sm text-ok">
              {notice}
            </p>
          )}
        </aside>

        <main className="min-w-0 p-4 sm:p-6" aria-live="polite">
          {analysis.error && (
            <p role="alert" className="rounded-md border border-danger p-3 text-danger text-sm">
              {analysis.error}
            </p>
          )}
          {!result && !analysis.error && <p role="status">Calcul du circuit…</p>}
          <CircuitSchematic key={spec.kind} spec={spec} />
          {result && (
            <>
              <section aria-labelledby="circuit-results-title" className="mt-6">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 id="circuit-results-title" className="font-semibold text-xl">
                      Résultats de l’analyse
                    </h2>
                    <p className="mt-1 text-ink-muted text-sm">
                      ω = {scientific(2 * Math.PI * result.spec.frequency)} rad/s
                    </p>
                  </div>
                  <Badge tone="neutral">modèle linéaire</Badge>
                </div>
                <dl className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <Result label="Impédance Z(ω)" value={complexValue(result.impedance, 'Ω')} />
                  <Result label="Pulsation de résonance ω₀" value={frequencyValue(result.resonanceOmega)} />
                  <Result label="Facteur de qualité Q" value={scientific(result.qualityFactor)} />
                  <Result label="Bande passante / coupure −3 dB" value={frequencyValue(result.bandwidth)} />
                </dl>
              </section>

              <section aria-labelledby="equivalent-title" className="mt-6">
                <h2 id="equivalent-title" className="font-semibold text-lg">
                  Équivalents de Thévenin et Norton
                </h2>
                <dl className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <Result label="Tension E_th" value={`${scientific(result.equivalent.voltage)} V`} />
                  <Result label="Impédance Z_th" value={complexValue(result.equivalent.impedance, 'Ω')} />
                  <Result
                    label="Résistance R_th"
                    value={
                      result.equivalent.resistance === null
                        ? 'N/A · impédance complexe'
                        : `${scientific(result.equivalent.resistance)} Ω`
                    }
                  />
                  <Result label="Courant I_N" value={complexValue(result.equivalent.current, 'A')} />
                </dl>
                <details className="mt-3 rounded-md border border-line bg-sunken p-3">
                  <summary className="cursor-pointer text-sm font-medium">
                    Afficher les étapes de calcul
                  </summary>
                  <ol className="mt-3 list-decimal space-y-2 pl-5 font-mono text-xs tnum">
                    {result.equivalent.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </details>
              </section>

              <section aria-labelledby="power-title" className="mt-6">
                <h2 id="power-title" className="font-semibold text-lg">
                  Bilan de puissance · tension efficace
                </h2>
                <dl className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                  <Result label="P active" value={`${scientific(result.power.active)} W`} />
                  <Result label="Q réactive" value={`${scientific(result.power.reactive)} var`} />
                  <Result label="S apparente" value={`${scientific(result.power.apparent)} VA`} />
                  <Result label="Facteur cos φ" value={scientific(result.power.powerFactor)} />
                  <Result label="Déphasage φ" value={`${scientific(result.power.phaseDeg)} °`} />
                </dl>
              </section>

              <section aria-labelledby="bode-title" className="mt-6">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 id="bode-title" className="font-semibold text-lg">
                      Diagramme de Bode
                    </h2>
                    <p className="mt-1 text-ink-muted text-sm">
                      Coupure à −3 dB : {frequencyValue(result.margins.cutoffOmega)}
                    </p>
                  </div>
                  <span className="font-mono text-xs tnum">
                    Marge de phase : {scientific(result.margins.phaseMarginDeg)} ° · marge de gain :{' '}
                    {scientific(result.margins.gainMarginDb)} dB
                  </span>
                </div>
                <div className="mt-3 grid gap-4 xl:grid-cols-2">
                  <SvgPlot
                    ariaLabel="Gain du filtre en décibels"
                    xLabel="Pulsation ω (rad/s, échelle logarithmique)"
                    yLabel="Gain (dB)"
                    logX
                    series={[
                      {
                        label: 'Gain',
                        color: '#38bdf8',
                        points: result.bode.map((point) => ({ x: point.omega, y: point.gainDb })),
                      },
                    ]}
                  />
                  <SvgPlot
                    ariaLabel="Phase du filtre en degrés"
                    xLabel="Pulsation ω (rad/s, échelle logarithmique)"
                    yLabel="Phase (°)"
                    logX
                    series={[
                      {
                        label: 'Phase',
                        color: '#a78bfa',
                        points: result.bode.map((point) => ({ x: point.omega, y: point.phase })),
                      },
                    ]}
                  />
                </div>
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
