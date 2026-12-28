import type { MechanismDef, MechanismState, Params } from '@kinetix/domain-kinematics';
import { defaultParams, LIBRARY } from '@kinetix/domain-kinematics';
import { Badge, Button, Slider } from '@kinetix/ui';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type uPlot from 'uplot';
import 'uplot/dist/uPlot.min.css';
import { download } from '@/lib/download';
import { formatValue } from '@/lib/format';
import { useCourseSamples } from '@/shared/mechanism/use-course-samples';
import { useReducedMotion } from '@/shared/use-reduced-motion';
import { csvFor, DEFAULT_MECHANISM, getMechanism, initialParams, type Sample } from './mechanism';
import { PhysicsSandbox } from './physics';

function CurveChart({ def, params, samples }: { def: MechanismDef; params: Params; samples: Sample[] }) {
  const host = useRef<HTMLDivElement>(null);
  const chart = useRef<uPlot | null>(null);
  const reducedMotion = useReducedMotion();
  const [loadError, setLoadError] = useState<string | null>(null);
  const outputs = useMemo(() => def.at(params, def.driver(params).min).outputs, [def, params]);
  const data = useMemo(() => {
    const x = samples.map((sample) => sample.angle);
    const y = outputs.map((_, index) => samples.map((sample) => sample.values[index] ?? 0));
    return [x, ...y] as [number[], ...number[][]];
  }, [outputs, samples]);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let disposed = false;
    let plot: uPlot | null = null;
    let observer: ResizeObserver | null = null;
    chart.current?.destroy();
    chart.current = null;
    setLoadError(null);

    const createChart = async () => {
      try {
        const { default: UPlot } = await import('uplot');
        if (disposed) return;
        const series: uPlot.Series[] = [
          { label: 'Angle (°)' },
          ...outputs.map((output, index) => ({
            label: `${output.label} (${output.unit})`,
            stroke: ['#38bdf8', '#f59e0b', '#a78bfa'][index % 3] ?? '#38bdf8',
            width: 2,
            points: { show: false },
          })),
        ];
        const firstAngle = samples[0]?.angle ?? 0;
        const lastAngle = samples[samples.length - 1]?.angle ?? 360;
        plot = new UPlot(
          {
            title: `${def.name} · course complète`,
            width: Math.max(element.clientWidth, 280),
            height: 280,
            padding: [12, 12, 0, 0],
            scales: { x: { range: [firstAngle, lastAngle] } },
            axes: [{ label: 'Angle d’entrée (°)' }, { label: 'Grandeur', side: 1 }],
            series,
            cursor: { show: !reducedMotion, drag: { x: true, y: false } },
            legend: { show: true, live: false },
          },
          data,
          element,
        );
        chart.current = plot;
        observer = new ResizeObserver(() =>
          plot?.setSize({ width: Math.max(element.clientWidth, 280), height: 280 }),
        );
        observer.observe(element);
      } catch (cause) {
        if (!disposed)
          setLoadError(cause instanceof Error ? cause.message : 'Le graphique est indisponible.');
      }
    };
    void createChart();
    return () => {
      disposed = true;
      observer?.disconnect();
      plot?.destroy();
      if (chart.current === plot) chart.current = null;
    };
  }, [data, def.name, outputs, reducedMotion, samples]);

  return (
    <div>
      <div
        ref={host}
        className="min-w-0 overflow-hidden"
        role="img"
        aria-label={`Graphique de ${def.name} sur une course complète`}
      />
      {loadError && (
        <p role="alert" className="mt-3 text-danger text-sm">
          Graphique indisponible : {loadError}
        </p>
      )}
      <details className="mt-3">
        <summary className="cursor-pointer font-medium text-sm">
          Voir les valeurs du graphique en tableau
        </summary>
        <div className="mt-3 max-h-64 overflow-auto rounded-md border border-line">
          <table className="w-full border-collapse text-left text-xs">
            <caption className="p-3 text-left text-ink-muted">
              Échantillons calculés sur une course complète
            </caption>
            <thead>
              <tr className="border-line border-b">
                <th className="p-2">Angle (°)</th>
                {outputs.map((output) => (
                  <th key={output.label} className="p-2">
                    {output.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {samples
                .filter((_, index) => index % 15 === 0)
                .map((sample) => (
                  <tr key={sample.angle} className="border-line border-b">
                    <td className="p-2 tnum">{sample.angle.toFixed(0)}</td>
                    {outputs.map((output, index) => (
                      <td key={output.label} className="p-2 tnum">
                        {(sample.values[index] ?? 0).toFixed(2)} {output.unit}
                      </td>
                    ))}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

export function MechanicsConsole() {
  const [mechanismId, setMechanismId] = useState(DEFAULT_MECHANISM.id);
  const def = getMechanism(mechanismId);
  const [params, setParams] = useState<Params>(() => initialParams(DEFAULT_MECHANISM));
  const [angle, setAngle] = useState(() => def.driver(params).min);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const angleRef = useRef(angle);
  angleRef.current = angle;
  const animationArea = useRef<HTMLElement>(null);
  const [animationVisible, setAnimationVisible] = useState(true);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const element = animationArea.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setAnimationVisible(entry?.isIntersecting ?? true),
      { rootMargin: '100px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const driver = useMemo(() => def.driver(params), [def, params]);
  const course = useCourseSamples(def, params);
  const samples = course.samples;
  const stateResult = useMemo<{ state: MechanismState | null; error: string | null }>(() => {
    try {
      return { state: def.at(params, angle), error: null };
    } catch (cause) {
      return { state: null, error: cause instanceof Error ? cause.message : String(cause) };
    }
  }, [angle, def, params]);
  const state = stateResult.state;
  const assemblyError = def.check(params);

  useEffect(() => {
    if (!playing || !animationVisible) return;
    let animation = 0;
    let last = performance.now();
    // Throttle le setState : la boucle rAF calcule à 60 Hz via angleRef, mais
    // le re-render React (scène + slider + lecteurs) ne suit qu'à ~30 Hz. La
    // scène reste fluide et les re-renders sont divisés par deux.
    let lastRender = 0;
    const tick = (now: number) => {
      const currentDriver = def.driver(params);
      const range = currentDriver.max - currentDriver.min;
      if (range <= 0) {
        setPlaying(false);
        return;
      }
      const elapsed = Math.min((now - last) / 1000, 0.1);
      last = now;
      let next = angleRef.current + currentDriver.speed * speed * elapsed;
      if (next > currentDriver.max) {
        if (currentDriver.periodic) next = currentDriver.min + ((next - currentDriver.min) % range);
        else {
          next = currentDriver.max;
          setPlaying(false);
        }
      }
      angleRef.current = next;
      if (now - lastRender >= 30) {
        lastRender = now;
        setAngle(next);
      }
      animation = requestAnimationFrame(tick);
    };
    animation = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animation);
  }, [def, params, playing, speed, animationVisible]);

  const choose = (id: string) => {
    const next = getMechanism(id);
    const nextParams = defaultParams(next);
    setMechanismId(id);
    setParams(nextParams);
    setAngle(next.driver(nextParams).min);
    setPlaying(false);
    setNotice(null);
    setError(null);
  };
  const updateParam = (id: string, value: number) => {
    setParams((current) => ({ ...current, [id]: value }));
    setPlaying(false);
    setError(null);
  };
  const updateAngle = (next: number) => {
    angleRef.current = next;
    setAngle(next);
    setPlaying(false);
  };
  const togglePlayback = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (reducedMotion) {
      setNotice(
        'Animation désactivée : votre préférence de mouvement réduit est active. Utilisez le curseur.',
      );
      return;
    }
    setError(null);
    setPlaying(true);
  };
  const exportCsv = () => {
    try {
      const reusable = samples.length === 181 ? samples : undefined;
      download(csvFor(def, params, reusable), `${def.id}-course.csv`, 'text/csv');
      setNotice(
        reusable ? 'CSV de la course exporté depuis les poses déjà calculées.' : 'CSV de la course exporté.',
      );
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  };
  const shownError = assemblyError ?? stateResult.error ?? error;

  return (
    <div className="flex flex-col">
      <header className="border-line border-b px-4 py-5 sm:px-6">
        <Badge tone="ok">Calculs réels · export CSV</Badge>
        <h1 className="mt-3 font-bold font-wide text-3xl">SimLab · console de mécanique</h1>
        <p className="mt-2 max-w-3xl text-ink-muted">
          Explorez douze mécanismes avec leurs paramètres, leur animation et leurs grandeurs sorties. Les
          courbes sont calculées sur toute la course.
        </p>
      </header>

      <div className="grid lg:grid-cols-[18rem_minmax(0,1fr)]">
        <aside
          aria-label="Choix du mécanisme et paramètres"
          className="border-line border-b p-4 lg:border-r lg:border-b-0"
        >
          <label htmlFor="mechanism" className="font-semibold">
            Mécanisme
          </label>
          <select
            id="mechanism"
            value={mechanismId}
            onChange={(event) => choose(event.currentTarget.value)}
            className="mt-2 h-11 w-full rounded-md border border-line-strong bg-sunken px-3 text-ink"
          >
            {LIBRARY.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <p className="mt-3 text-ink-muted text-sm">{def.summary}</p>
          <div className="mt-5 space-y-4">
            {def.params.map((param) => (
              <div key={param.id}>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <label htmlFor={`param-${param.id}`}>{param.label}</label>
                  <output htmlFor={`param-${param.id}`} className="font-mono tnum">
                    {formatValue(params[param.id] ?? param.default, param.unit)}
                  </output>
                </div>
                <Slider
                  label={param.label}
                  value={params[param.id] ?? param.default}
                  min={param.min}
                  max={param.max}
                  step={param.step}
                  valueText={formatValue(params[param.id] ?? param.default, param.unit)}
                  onChange={(value) => updateParam(param.id, value)}
                />
              </div>
            ))}
          </div>
          {shownError && (
            <p role="alert" className="mt-4 text-danger text-sm">
              {shownError}
            </p>
          )}
          <Button
            size="sm"
            variant="ghost"
            className="mt-5"
            onClick={() => {
              const nextParams = defaultParams(def);
              setParams(nextParams);
              setAngle(def.driver(nextParams).min);
              setPlaying(false);
              setError(null);
            }}
          >
            Paramètres par défaut
          </Button>
          <Button size="sm" variant="ghost" className="mt-2" onClick={exportCsv}>
            Exporter la course CSV
          </Button>
          {notice && (
            <p className="mt-3 text-sm" role="status">
              {notice}
            </p>
          )}
        </aside>

        <div className="min-w-0">
          <section ref={animationArea} aria-labelledby="animation-title" className="border-line border-b p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 id="animation-title" className="font-semibold text-lg">
                  Mouvement cinématique
                </h2>
                <p className="text-ink-muted text-sm">
                  {driver.label} : {angle.toFixed(1)}
                  {driver.unit}
                </p>
              </div>
              <Button size="sm" variant={playing ? 'primary' : 'secondary'} onClick={togglePlayback}>
                {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
                {playing ? 'Pause' : 'Lecture'}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  updateAngle(driver.min);
                  setNotice(null);
                }}
              >
                <RotateCcw size={15} aria-hidden="true" /> Début
              </Button>
            </div>
            <div className="mt-4">
              <div className="flex justify-between text-sm">
                <label htmlFor="angle">Angle d’entrée</label>
                <output>
                  {angle.toFixed(1)}
                  {driver.unit}
                </output>
              </div>
              <Slider
                label="Angle d’entrée du mécanisme"
                value={angle}
                min={driver.min}
                max={driver.max}
                step={0.5}
                valueText={`${angle.toFixed(1)} ${driver.unit}`}
                onChange={updateAngle}
              />
            </div>
            <div className="mt-3 max-w-sm">
              <div className="flex justify-between text-sm">
                <label htmlFor="speed">Vitesse de lecture</label>
                <output>{speed.toFixed(1)}×</output>
              </div>
              <Slider
                label="Vitesse de lecture"
                value={speed}
                min={0.1}
                max={3}
                step={0.1}
                onChange={setSpeed}
              />
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-3" aria-live="polite">
              {state?.outputs.map((output) => (
                <div key={output.label} className="rounded-lg border border-line bg-sunken p-3">
                  <p className="text-ink-muted text-xs">{output.label}</p>
                  <p className="mt-1 font-mono text-xl tnum">{formatValue(output.value, output.unit)}</p>
                </div>
              ))}
            </div>
            {state && (
              <div className="mt-4 overflow-auto rounded-lg border border-line">
                <table className="w-full border-collapse text-left text-sm">
                  <caption className="p-3 text-left text-ink-muted">Pose courante et articulations</caption>
                  <thead>
                    <tr className="border-line border-b">
                      <th className="p-2">Corps</th>
                      <th className="p-2">Rôle</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.bodies.map((body) => (
                      <tr key={body.id} className="border-line border-b">
                        <td className="p-2">{body.name}</td>
                        <td className="p-2 text-ink-muted">{body.ground ? 'Bâti fixe' : 'Solide mobile'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section aria-labelledby="curves-title" className="border-line border-b p-4">
            <h2 id="curves-title" className="mb-4 font-semibold text-lg">
              Courbes de sortie
            </h2>
            {course.status === 'loading' ? (
              <p role="status" className="text-ink-muted text-sm">
                Calcul des 181 poses dans un worker…
              </p>
            ) : samples.length > 0 ? (
              <CurveChart def={def} params={params} samples={samples} />
            ) : (
              <p role="alert" className="text-danger text-sm">
                {course.error ?? 'Les courbes ne peuvent pas être calculées.'}
              </p>
            )}
            {course.error && samples.length > 0 && (
              <p role="status" className="mt-3 text-warn text-sm">
                {course.error} Les courbes affichées utilisent le repli local.
              </p>
            )}
          </section>
          <PhysicsSandbox />
        </div>
      </div>
    </div>
  );
}
