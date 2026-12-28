import { Badge, Button, Slider } from '@kinetix/ui';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatSI } from '@/lib/format';
import { MEDIA } from '@/lib/media';
import { BomRow, RoverkitSection, RoverkitShell } from '@/shared/roverkit/shell';
import { useReducedMotion } from '@/shared/use-reduced-motion';
import {
  DEFAULT_OBSTACLES,
  DEFAULT_ROVER,
  isColliding,
  projectObstacles,
  projectRover,
  type RoverState,
  stepRover,
  ultrasonicDistance,
} from './rover';

/** Liste réelle des composants d'un rover (RoverKit-style BOM). */
const BOM: { name: string; detail: string }[] = [
  { name: 'Châssis acrylique', detail: '3 plateaux (bas, milieu, haut)' },
  { name: 'Moteurs TT à réducteur', detail: '4 × 3–6 V, 1:48' },
  { name: 'Roues', detail: '4 × 65 mm' },
  { name: 'Driver L9110S', detail: 'double pont en H' },
  { name: 'Arduino UNO R3', detail: '+ Sensor Shield V5' },
  { name: 'Capteur ultrason HC-SR04', detail: '+ support SG90' },
  { name: 'Servomoteur SG90', detail: 'cornes et vis' },
  { name: 'Cellules 18650', detail: '2 × avec support série' },
  { name: 'LED 10 mm + 220 Ω', detail: '+ buzzer actif 5 V' },
  { name: 'Interrupteur', detail: 'DC 5.5 × 2.1 mm' },
  { name: 'Fils jumper F–F', detail: '20 × 15 cm + fil de liaison' },
];

const STEPS = [
  { n: 1, title: 'Sortir les pièces', detail: 'Disposez chaque composant sur le tapis.' },
  { n: 2, title: 'Monter les roues', detail: 'Fixez les 4 moteurs TT et les roues sur le châssis.' },
  { n: 3, title: 'Brancher le driver', detail: 'L9110S entre Arduino et les moteurs.' },
  { n: 4, title: 'Capteur + servo', detail: 'HC-SR04 sur le support SG90 en tête.' },
  { n: 5, title: 'Alimentation', detail: '2 × 18650 en série + interrupteur.' },
  { n: 6, title: 'Téléverser', detail: 'Chargez le programme dans l’IDE Arduino.' },
];

export default function RoboticsSimPage() {
  const reducedMotion = useReducedMotion();
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(70);
  const [leftRpm, setLeftRpm] = useState(0);
  const [rightRpm, setRightRpm] = useState(0);
  const [servo, setServo] = useState(90);
  const [led, setLed] = useState(false);
  const [buzzer, setBuzzer] = useState(false);
  const [checked, setChecked] = useState<boolean[]>(() => BOM.map(() => false));
  const [state, setState] = useState<RoverState>({ x: 0, y: 0, heading: 0 });
  const [collision, setCollision] = useState(false);
  const [distance, setDistance] = useState(0);
  const [log, setLog] = useState<string[]>([]);
  const rafRef = useRef(0);
  const lastRef = useRef(0);
  const stateRef = useRef(state);
  stateRef.current = state;

  const appendLog = useCallback((line: string) => {
    setLog((prev) => [...prev.slice(-30), line]);
  }, []);

  // Démarrage : ligne de boot du monteur série, calculée.
  useEffect(() => {
    appendLog(`[boot] RoverKit — simulation locale`);
    appendLog(`[boot] Arduino UNO · ATmega328P @ 16 MHz`);
    appendLog(`[boot] HC-SR04 prêt · SG90 centré · L9110S prêt`);
  }, [appendLog]);

  // Boucle d'animation : calcul réel à 60 Hz via rAF, re-render throttle.
  useEffect(() => {
    if (!running) return;
    let lastRender = 0;
    const tick = (now: number) => {
      const dt = lastRef.current ? Math.min((now - lastRef.current) / 1000, 0.05) : 0;
      lastRef.current = now;
      const l = leftRpm * (speed / 100);
      const r = rightRpm * (speed / 100);
      const next = stepRover(stateRef.current, l, r, dt, DEFAULT_ROVER);
      stateRef.current = next;
      if (now - lastRender >= 30) {
        lastRender = now;
        setState(next);
        setDistance(ultrasonicDistance(next, DEFAULT_ROVER, DEFAULT_OBSTACLES));
        setCollision(isColliding(next, DEFAULT_ROVER, DEFAULT_OBSTACLES));
        if (isColliding(next, DEFAULT_ROVER, DEFAULT_OBSTACLES)) {
          setRunning(false);
          appendLog(`[${new Date().toLocaleTimeString('fr-FR')}] Collision — simulation stoppée.`);
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [running, leftRpm, rightRpm, speed, appendLog]);

  // Log du monteur série à vitesse réduite quand les lectures changent.
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const s = stateRef.current;
      appendLog(
        `[${new Date().toLocaleTimeString('fr-FR')}] Pos ${formatSI(s.x, 2)},${formatSI(s.y, 2)} m · Vitesse ${formatSI(
          (Math.abs(leftRpm - rightRpm) / 60) * 2 * Math.PI * DEFAULT_ROVER.wheelRadius * (speed / 100) * 60,
          0,
        )} % · Distance ${formatSI(distance * 100, 0)} cm`,
      );
    }, 500);
    return () => clearInterval(id);
  }, [running, leftRpm, rightRpm, speed, distance, appendLog]);

  // Clavier WASD / 1-3 / L / B.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      if (k === 'w') setLeftRpm((v) => Math.min(200, v + 20));
      if (k === 's') setLeftRpm((v) => Math.max(-200, v - 20));
      if (k === 'd') setRightRpm((v) => Math.min(200, v + 20));
      if (k === 'a') setRightRpm((v) => Math.max(-200, v - 20));
      if (k === '1') setSpeed(40);
      if (k === '2') setSpeed(70);
      if (k === '3') setSpeed(100);
      if (k === 'l') setLed((v) => !v);
      if (k === 'b') setBuzzer((v) => !v);
      if (k === ' ') {
        e.preventDefault();
        setRunning((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const reset = () => {
    setState({ x: 0, y: 0, heading: 0 });
    setLeftRpm(0);
    setRightRpm(0);
    setRunning(false);
    setCollision(false);
    setDistance(ultrasonicDistance({ x: 0, y: 0, heading: 0 }, DEFAULT_ROVER, DEFAULT_OBSTACLES));
    appendLog(`[${new Date().toLocaleTimeString('fr-FR')}] Rover repositionné au centre.`);
  };

  const speedPct = useMemo(() => Math.round((Math.abs(leftRpm - rightRpm) / 200) * 100), [leftRpm, rightRpm]);

  return (
    <RoverkitShell
      title="Robotics Simulation"
      subtitle="Rover à roues différentielles : assemblez le BOM, pilotez en direct, la simulation calcule la position, la distance capteur et la collision."
      badge={{ label: 'Simulation réelle · calcul local', tone: 'ok' }}
      background={MEDIA.simulationBackground}
      left={
        <>
          <RoverkitSection id="bom" title="Bill of materials" description="0 / 11" count={BOM.length}>
            <ul className="flex flex-col gap-0.5">
              {BOM.map((b, i) => (
                <BomRow
                  key={b.name}
                  checked={checked[i] ?? false}
                  name={b.name}
                  detail={b.detail}
                  onToggle={() => setChecked((prev) => prev.map((c, j) => (j === i ? !c : c)))}
                />
              ))}
            </ul>
          </RoverkitSection>
          <RoverkitSection id="workbench" title="Workbench" description="Étapes de montage">
            <ol className="flex flex-col gap-2">
              {STEPS.map((s) => (
                <li key={s.n} className="flex gap-2 text-sm">
                  <span className="font-mono text-ink-faint">{String(s.n).padStart(2, '0')}</span>
                  <span>
                    <span className="block text-ink">{s.title}</span>
                    <span className="block text-ink-muted text-xs">{s.detail}</span>
                  </span>
                </li>
              ))}
            </ol>
          </RoverkitSection>
        </>
      }
      center={
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="border-line flex flex-wrap items-center gap-3 border-b bg-sunken/60 px-4 py-3">
            <Button
              size="sm"
              variant={running ? 'danger' : 'primary'}
              onClick={() => setRunning((v) => !v)}
              disabled={collision}
            >
              {running ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
              {running ? 'Pause' : 'Démarrer'}
            </Button>
            <Button size="sm" variant="ghost" onClick={reset}>
              <RotateCcw size={15} aria-hidden="true" /> Recentrer
            </Button>
            {collision ? <Badge tone="danger">Collision</Badge> : null}
            <span className="ml-auto font-mono text-xs text-ink-faint">
              <span className="tnum">WASD</span> roues · <span className="tnum">Espace</span> pause ·{' '}
              <span className="tnum">1–3</span> vitesse
            </span>
          </div>
          <RoverArena state={state} running={running} reducedMotion={reducedMotion} led={led} servo={servo} />
          <div className="border-line grid grid-cols-2 gap-3 border-t p-4 sm:grid-cols-4">
            <Metric label="Position X" value={formatSI(state.x, 2)} unit="m" />
            <Metric label="Position Y" value={formatSI(state.y, 2)} unit="m" />
            <Metric label="Angle" value={formatSI((state.heading * 180) / Math.PI, 0)} unit="°" />
            <Metric label="Vitesse" value={formatSI(speedPct, 0)} unit="%" />
          </div>
          <div className="grid flex-1 grid-cols-1 gap-4 p-4 lg:grid-cols-2">
            <div className="rounded-md border border-line bg-sunken/40 p-3">
              <h3 className="font-semibold text-sm">Commande moteurs</h3>
              <p className="mt-1 text-ink-muted text-xs">Vitesse de roue gauche / droite (tr/min).</p>
              <div className="mt-3 flex flex-col gap-3">
                <Slider
                  id="left"
                  label="Moteur gauche"
                  min={-200}
                  max={200}
                  step={5}
                  value={leftRpm}
                  valueText={`${leftRpm} tr/min`}
                  onChange={setLeftRpm}
                />
                <Slider
                  id="right"
                  label="Moteur droit"
                  min={-200}
                  max={200}
                  step={5}
                  value={rightRpm}
                  valueText={`${rightRpm} tr/min`}
                  onChange={setRightRpm}
                />
              </div>
            </div>
            <div className="rounded-md border border-line bg-sunken/40 p-3">
              <h3 className="font-semibold text-sm">Actuateurs</h3>
              <div className="mt-3 flex flex-col gap-3">
                <Slider
                  id="speed"
                  label="Vitesse globale"
                  min={0}
                  max={100}
                  step={5}
                  value={speed}
                  valueText={`${speed} %`}
                  onChange={setSpeed}
                />
                <Slider
                  id="servo"
                  label="Servomoteur SG90"
                  min={0}
                  max={180}
                  step={1}
                  value={servo}
                  valueText={`${servo}°`}
                  onChange={setServo}
                />
                <div className="flex gap-2">
                  <Button size="sm" variant={led ? 'primary' : 'secondary'} onClick={() => setLed((v) => !v)}>
                    LED {led ? 'ON' : 'OFF'}
                  </Button>
                  <Button
                    size="sm"
                    variant={buzzer ? 'primary' : 'secondary'}
                    onClick={() => setBuzzer((v) => !v)}
                  >
                    Buzzer {buzzer ? 'ON' : 'OFF'}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      }
      right={
        <>
          <RoverkitSection id="serial" title="Serial monitor" description="Lectures calculées">
            <div
              className="h-56 overflow-y-auto rounded-md border border-line bg-canvas/80 p-2 font-mono text-xs leading-relaxed"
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
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Metric label="Distance" value={formatSI(distance * 100, 0)} unit="cm" />
              <Metric label="Capteur" value={distance < 0.2 ? 'Proche' : 'Libre'} />
            </div>
          </RoverkitSection>
          <RoverkitSection id="specs" title="Specs" description="Données calculées">
            <dl className="flex flex-col gap-2 text-sm">
              <Spec label="Écart roues" value={`${DEFAULT_ROVER.wheelBase} m`} />
              <Spec label="Rayon roue" value={`${DEFAULT_ROVER.wheelRadius} m`} />
              <Spec label="RPM max" value={`${DEFAULT_ROVER.maxWheelRpm} tr/min`} />
              <Spec label="Aire" value={`${DEFAULT_ROVER.arenaSize} × ${DEFAULT_ROVER.arenaSize} m`} />
              <Spec label="Obstacles" value={`${DEFAULT_OBSTACLES.length} rectangles`} />
            </dl>
          </RoverkitSection>
        </>
      }
    />
  );
}

function Metric({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="rounded-md border border-line bg-sunken p-2">
      <dt className="text-ink-muted text-xs">{label}</dt>
      <dd className="mt-0.5 font-mono text-sm tnum">
        {value}
        {unit ? <span className="text-ink-faint"> {unit}</span> : null}
      </dd>
    </div>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="font-mono tnum">{value}</dd>
    </div>
  );
}

function RoverArena({
  state,
  running,
  reducedMotion,
  led,
  servo,
}: {
  state: RoverState;
  running: boolean;
  reducedMotion: boolean;
  led: boolean;
  servo: number;
}) {
  const size = 520;
  const padding = 28;
  const proj = projectRover(state, DEFAULT_ROVER, size, size, padding);
  const obstacles = projectObstacles(DEFAULT_OBSTACLES, DEFAULT_ROVER, size, size, padding);
  const half = DEFAULT_ROVER.arenaSize / 2;
  const scale = proj.scale;
  const headLen = 0.12 * scale;
  const ledX = proj.x + Math.cos(proj.heading) * 0.06 * scale;
  const ledY = proj.y - Math.sin(proj.heading) * 0.06 * scale;
  const servoX =
    proj.x + Math.cos(proj.heading) * 0.08 * scale + Math.cos(((servo - 90) * Math.PI) / 180) * 0.05 * scale;
  const servoY =
    proj.y - Math.sin(proj.heading) * 0.08 * scale - Math.sin(((servo - 90) * Math.PI) / 180) * 0.05 * scale;

  return (
    <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden p-4">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="size-full max-w-full"
        role="img"
        aria-label="Aire de simulation du rover"
      >
        {/* Grille */}
        {Array.from({ length: 7 }).map((_, i) => {
          const t = -half + (i / 6) * DEFAULT_ROVER.arenaSize;
          const gx = size / 2 + t * scale;
          return (
            <g key={`gx-${t}`} stroke="var(--k-line)" strokeWidth={1}>
              <line x1={gx} y1={padding} x2={gx} y2={size - padding} />
              <line x1={padding} y1={gx} x2={size - padding} y2={gx} />
            </g>
          );
        })}
        {/* Bord de l'aire */}
        <rect
          x={padding}
          y={padding}
          width={size - padding * 2}
          height={size - padding * 2}
          rx={8}
          fill="var(--k-canvas)"
          stroke="var(--k-line-strong)"
          strokeWidth={2}
        />
        {/* Obstacles */}
        {obstacles.map((o) => (
          <rect
            key={`obs-${o.x}-${o.y}`}
            x={o.x}
            y={o.y}
            width={o.w}
            height={o.h}
            rx={4}
            fill="var(--k-surface)"
            stroke="var(--k-line-strong)"
          />
        ))}
        {/* Rover */}
        <g transform={`translate(${proj.x} ${proj.y}) rotate(${(proj.heading * 180) / Math.PI})`}>
          <rect
            x={-0.09 * scale}
            y={-0.06 * scale}
            width={0.18 * scale}
            height={0.12 * scale}
            rx={3}
            fill="var(--k-accent)"
          />
          <circle cx={-0.06 * scale} cy={0.06 * scale} r={0.025 * scale} fill="var(--k-ink)" />
          <circle cx={0.06 * scale} cy={0.06 * scale} r={0.025 * scale} fill="var(--k-ink)" />
        </g>
        {/* Flèche de capteur */}
        <line
          x1={proj.x}
          y1={proj.y}
          x2={proj.x + Math.cos(proj.heading) * headLen}
          y2={proj.y - Math.sin(proj.heading) * headLen}
          stroke="var(--k-accent)"
          strokeWidth={2}
          strokeDasharray={running && !reducedMotion ? '4 3' : 'none'}
        />
        {/* LED */}
        {led ? (
          <circle cx={ledX} cy={ledY} r={5} fill={running ? 'var(--k-accent)' : 'var(--k-ink-faint)'}>
            {running && !reducedMotion ? (
              <animate attributeName="opacity" values="1;0.4;1" dur="0.6s" repeatCount="indefinite" />
            ) : null}
          </circle>
        ) : null}
        {/* Servo */}
        <line x1={proj.x} y1={proj.y} x2={servoX} y2={servoY} stroke="var(--k-line-strong)" strokeWidth={2} />
      </svg>
    </div>
  );
}
