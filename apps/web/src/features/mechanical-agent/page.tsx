import type { MechanismDef, Params } from '@kinetix/domain-kinematics';
import { analyzeDefinition, defaultParams, LIBRARY } from '@kinetix/domain-kinematics';
import { Badge, Button, Slider } from '@kinetix/ui';
import { Bot, LoaderCircle } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { askSpark } from '@/lib/api';
import { formatSI } from '@/lib/format';
import { MEDIA } from '@/lib/media';
import { MechanismStage } from '@/shared/mechanism/stage';
import { RoverkitSection, RoverkitShell } from '@/shared/roverkit/shell';
import { describeHealth, useHealth } from '@/store/health';

const AGENT_PROMPTS = [
  {
    id: 'analyse',
    label: 'Analyser la mobilité',
    prompt: 'Analyse la mobilité m et l hyperstatisme h de ce mécanisme.',
  },
  {
    id: 'liaisons',
    label: 'Proposer des liaisons',
    prompt: 'Propose des remplacements de liaisons pour annuler l hyperstatisme.',
  },
  {
    id: 'interpretation',
    label: 'Interpréter le résultat',
    prompt: 'Interprète les valeurs de mobilité et hyperstatisme calculées.',
  },
];

/** Le premier mécanisme existe toujours ; garantit un MechanismDef défini. */
const FIRST: MechanismDef = LIBRARY[0] ?? ({ id: 'bielle-manivelle' } as MechanismDef);

export default function MechanicalAgentPage() {
  const health = useHealth();
  const [healthLabel, healthTone] = describeHealth(health);
  const [defId, setDefId] = useState<string>(FIRST.id);
  const def: MechanismDef = useMemo(() => LIBRARY.find((d) => d.id === defId) ?? FIRST, [defId]);
  const [params, setParams] = useState<Params>(() => defaultParams(def));
  const [angle, setAngle] = useState(() => def.driver(params).min);
  const [playing, setPlaying] = useState(false);
  const [agentBusy, setAgentBusy] = useState(false);
  const [agentMsg, setAgentMsg] = useState<string | null>(null);
  const [log, setLog] = useState<string[]>([]);

  // Analyse réelle du mécanisme : mobilité et hyperstatisme calculés.
  const analysis = useMemo(() => analyzeDefinition(def, params, def.space), [def, params]);
  const m = analysis.generic.m;
  const h = analysis.generic.h;

  // Changement de mécanisme.
  useEffect(() => {
    const next = LIBRARY.find((d) => d.id === defId) ?? FIRST;
    if (!next) return;
    setParams(defaultParams(next));
    setAngle(next.driver(defaultParams(next)).min);
  }, [defId]);

  // Boucle d'animation réelle (throttle 30 Hz).
  useEffect(() => {
    if (!playing || !def) return;
    let last = 0;
    let raf = 0;
    const tick = (now: number) => {
      if (now - last >= 30) {
        last = now;
        const driver = def.driver(params);
        let next = angle + driver.speed * 0.01;
        if (next > driver.max) {
          next = driver.periodic
            ? driver.min + ((next - driver.min) % (driver.max - driver.min))
            : driver.max;
          if (!driver.periodic) setPlaying(false);
        }
        setAngle(next);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, def, params, angle]);

  const appendLog = useCallback((line: string) => {
    setLog((prev) => [...prev.slice(-30), line]);
  }, []);

  useEffect(() => {
    if (!def) return;
    appendLog(`[agent] mécanisme chargé : ${def.name} (${def.id})`);
    appendLog(`[calcul] mobilité m = ${m}, hyperstatisme h = ${h}`);
  }, [def, m, h, appendLog]);

  const runAgent = async (prompt: string) => {
    if (!def) return;
    setAgentBusy(true);
    setAgentMsg(null);
    appendLog(`[agent] requête : « ${prompt.slice(0, 40)}… »`);
    try {
      const response = await askSpark(`${prompt}\nMécanisme : ${def.name}. m = ${m}, h = ${h}.`);
      if (response.ok) {
        setAgentMsg(response.spec.summary || 'Réponse IA reçue et vérifiée localement.');
        appendLog(`[agent] ${response.model} : réponse reçue (${response.latencyMs} ms)`);
      } else {
        setAgentMsg(response.message);
        appendLog(`[agent] échec serveur : ${response.message}`);
      }
    } catch (cause) {
      setAgentMsg(cause instanceof Error ? cause.message : String(cause));
      appendLog(`[agent] exception : ${cause instanceof Error ? cause.message : String(cause)}`);
    } finally {
      setAgentBusy(false);
    }
  };

  const tone = healthTone === 'accent' ? 'neutral' : healthTone;

  return (
    <RoverkitShell
      title="Mechanical Simulation Agent"
      subtitle="Un agent IA analyse un mécanisme réel : mobilité et hyperstatisme calculés, simulation animée et diagnostics de l'agent."
      badge={{ label: `IA : ${healthLabel}`, tone }}
      background={MEDIA.agentsBackground}
      left={
        <>
          <RoverkitSection id="library" title="Mécanismes" description="Bibliothèque">
            <ul className="flex flex-col gap-0.5">
              {LIBRARY.map((d) => (
                <li key={d.id}>
                  <button
                    type="button"
                    onClick={() => setDefId(d.id)}
                    className={`w-full rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-elevated ${
                      d.id === defId ? 'bg-elevated font-medium' : 'text-ink-muted'
                    }`}
                  >
                    {d.name}
                  </button>
                </li>
              ))}
            </ul>
          </RoverkitSection>
          <RoverkitSection id="agent" title="Agent" description="Actions IA">
            <ul className="flex flex-col gap-1">
              {AGENT_PROMPTS.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => void runAgent(p.prompt)}
                    disabled={agentBusy}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-elevated disabled:opacity-50"
                  >
                    <Bot size={14} className="shrink-0 text-accent-ink" aria-hidden="true" />
                    {p.label}
                  </button>
                </li>
              ))}
            </ul>
            {agentBusy ? (
              <p className="mt-2 flex items-center gap-2 text-ink-muted text-xs">
                <LoaderCircle size={14} className="animate-spin" aria-hidden="true" /> Agent en cours…
              </p>
            ) : null}
            {agentMsg ? (
              <p className="mt-2 rounded-md border border-line bg-sunken/60 p-2 text-xs text-ink-muted">
                {agentMsg}
              </p>
            ) : null}
          </RoverkitSection>
        </>
      }
      center={
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="border-line flex flex-wrap items-center gap-3 border-b bg-sunken/60 px-4 py-3">
            <Badge tone={m > 0 ? 'ok' : 'warn'}>m = {m}</Badge>
            <Badge tone={h > 0 ? 'danger' : 'ok'}>h = {h}</Badge>
            <Button
              size="sm"
              variant={playing ? 'danger' : 'primary'}
              onClick={() => setPlaying((v) => !v)}
              disabled={!def}
            >
              {playing ? 'Pause' : 'Démarrer'}
            </Button>
            <span className="ml-auto font-mono text-xs text-ink-faint">
              Angle : <span className="tnum">{formatSI(angle, 1)}</span>
            </span>
          </div>
          <div className="min-h-[26rem] flex-1">
            {def ? <MechanismStage def={def} params={params} /> : null}
          </div>
          <div className="grid grid-cols-2 gap-3 border-t p-4 sm:grid-cols-4">
            <Metric label="S (solides)" value={String(analysis.generic.S)} />
            <Metric label="L (liaisons)" value={String(analysis.generic.L)} />
            <Metric label="m (mobilité)" value={String(m)} />
            <Metric label="h (hyperstatisme)" value={String(h)} />
          </div>
          <div className="grid flex-1 grid-cols-1 gap-4 p-4 lg:grid-cols-2">
            <div className="rounded-md border border-line bg-sunken/40 p-3">
              <h3 className="font-semibold text-sm">Paramètres du mécanisme</h3>
              <div className="mt-3 flex flex-col gap-3">
                {def?.params.map((p) => (
                  <Slider
                    key={p.id}
                    id={p.id}
                    label={p.label}
                    min={p.min}
                    max={p.max}
                    step={p.step}
                    value={params[p.id] ?? p.default}
                    valueText={`${formatSI(params[p.id] ?? p.default, 1)} ${p.unit ?? ''}`}
                    onChange={(v) => setParams((cur) => ({ ...cur, [p.id]: v }))}
                  />
                ))}
              </div>
            </div>
            <div className="rounded-md border border-line bg-sunken/40 p-3">
              <h3 className="font-semibold text-sm">Diagnostics</h3>
              <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">
                <Metric label="Ic" value={String(analysis.generic.Ic)} />
                <Metric label="Ec" value={String(analysis.generic.Ec)} />
                <Metric label="rc (rang)" value={String(analysis.generic.rc)} />
                <Metric label="γ" value={String(analysis.generic.gamma)} />
                <Metric label="Grübler" value={String(analysis.generic.grubler)} />
                <Metric label="Espace" value={analysis.space === 'plan' ? 'Plan' : 'Spatial'} />
              </dl>
            </div>
          </div>
        </div>
      }
      right={
        <>
          <RoverkitSection id="serial" title="Serial monitor" description="Agent + calculs">
            <div
              className="h-48 overflow-y-auto rounded-md border border-line bg-canvas/80 p-2 font-mono text-xs leading-relaxed"
              role="log"
              aria-live="polite"
            >
              {log.length === 0 ? <p className="text-ink-faint">[vide]</p> : null}
              {log.map((line) => (
                <p key={line} className="text-ink-muted">
                  {line}
                </p>
              ))}
            </div>
          </RoverkitSection>
          <RoverkitSection id="result" title="Résultat calculé" description="m et h">
            <p className="text-2xl font-bold font-mono tnum">
              m = {m}, h = {h}
            </p>
            <p className="mt-1 text-ink-muted text-xs">
              {m > 0 && h === 0
                ? 'Mécanisme mobile et isostatique.'
                : h > 0
                  ? 'Hyperstatisme : le mécanisme est sur-contraint.'
                  : 'Mécanisme immobile.'}
            </p>
          </RoverkitSection>
        </>
      }
    />
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-line bg-sunken p-2">
      <dt className="text-ink-muted text-xs">{label}</dt>
      <dd className="mt-0.5 font-mono text-sm tnum">{value}</dd>
    </div>
  );
}
