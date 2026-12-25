import type { RigidBody, World } from '@dimforge/rapier3d-compat';

type RapierModule = typeof import('@dimforge/rapier3d-compat');

import { Button, Slider } from '@kinetix/ui';
import { RotateCcw, Zap } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

const START: readonly (readonly [number, number, number])[] = [
  [-2.4, 5.5, 0],
  [-1.2, 6.5, 0.4],
  [0, 7.5, -0.3],
  [1.2, 6.3, 0.2],
  [2.4, 5.6, -0.4],
];
const COLORS = ['#38bdf8', '#f59e0b', '#a78bfa', '#34d399', '#fb7185'];

interface BodyState {
  body: RigidBody;
  color: string;
}

function drawScene(canvas: HTMLCanvasElement | null, bodies: BodyState[]) {
  const context = canvas?.getContext('2d');
  if (!canvas || !context) return;
  const { width, height } = canvas;
  context.clearRect(0, 0, width, height);
  context.fillStyle = '#0b1220';
  context.fillRect(0, 0, width, height);
  context.strokeStyle = '#334155';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(0, height - 20);
  context.lineTo(width, height - 20);
  context.stroke();
  const scale = Math.min(width / 12, height / 12);
  for (const { body, color } of bodies) {
    const position = body.translation();
    const x = width / 2 + position.x * scale;
    const y = height - 20 - (position.y + 0.2) * scale;
    context.beginPath();
    context.arc(x, y, Math.max(4, 0.42 * scale), 0, Math.PI * 2);
    context.fillStyle = color;
    context.fill();
    context.strokeStyle = '#e2e8f0';
    context.stroke();
  }
}

let rapierReady: Promise<RapierModule> | undefined;
const loadRapier = () => {
  rapierReady ??= import('@dimforge/rapier3d-compat')
    .then(async (module) => {
      await module.init();
      return module;
    })
    .catch((cause) => {
      rapierReady = undefined;
      throw cause;
    });
  return rapierReady;
};

/** Petit bac à sable physique : les corps sont de vrais corps Rapier/WASM. */
export function PhysicsSandbox() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const rapier = useRef<RapierModule | null>(null);
  const bodies = useRef<BodyState[]>([]);
  const initialGravity = useRef(-9.81);
  const [ready, setReady] = useState(false);
  const [running, setRunning] = useState(false);
  const [gravity, setGravity] = useState(-9.81);
  const [count, setCount] = useState(5);
  const [error, setError] = useState<string | null>(null);
  const [time, setTime] = useState(0);
  const section = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const element = section.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry?.isIntersecting ?? true), {
      rootMargin: '100px',
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const resetBodies = useCallback((amount: number) => {
    const simulation = world.current;
    const RAPIER = rapier.current;
    if (!simulation || !RAPIER) return;
    for (const item of bodies.current) simulation.removeRigidBody(item.body);
    bodies.current = [];
    for (let index = 0; index < amount; index += 1) {
      const start = START[index % START.length] ?? [0, 5, 0];
      const body = simulation.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic()
          .setTranslation(start[0] + (index % 2) * 0.08, start[1] + index * 0.35, start[2])
          .setLinearDamping(0.08)
          .setAngularDamping(0.12)
          .setCcdEnabled(true),
      );
      simulation.createCollider(
        RAPIER.ColliderDesc.ball(0.42).setRestitution(0.72).setFriction(0.45).setDensity(1.2),
        body,
      );
      bodies.current.push({ body, color: COLORS[index % COLORS.length] ?? '#38bdf8' });
    }
    setTime(0);
    drawScene(canvas.current, bodies.current);
  }, []);

  useEffect(() => {
    let disposed = false;
    let simulation: World | null = null;
    void (async () => {
      try {
        const RAPIER = await loadRapier();
        if (disposed) return;
        rapier.current = RAPIER;
        simulation = new RAPIER.World({ x: 0, y: initialGravity.current, z: 0 });
        simulation.integrationParameters.dt = 1 / 60;
        world.current = simulation;
        simulation.createCollider(
          RAPIER.ColliderDesc.cuboid(5, 0.2, 4).setTranslation(0, -0.2, 0).setRestitution(0.65),
        );
        for (const x of [-5, 5]) {
          simulation.createCollider(
            RAPIER.ColliderDesc.cuboid(0.2, 4, 4).setTranslation(x, 3.8, 0).setRestitution(0.6),
          );
        }
        setReady(true);
      } catch (cause) {
        if (!disposed) setError(cause instanceof Error ? cause.message : String(cause));
      }
    })();
    return () => {
      disposed = true;
      if (simulation) simulation.free();
      world.current = null;
      rapier.current = null;
      bodies.current = [];
    };
  }, []);

  useEffect(() => {
    if (world.current) world.current.gravity = { x: 0, y: gravity, z: 0 };
  }, [gravity]);

  useEffect(() => {
    if (ready) resetBodies(count);
  }, [count, ready, resetBodies]);

  useEffect(() => {
    if (!ready || !running || !visible) return;
    let animation = 0;
    let last = performance.now();
    let accumulator = 0;
    const tick = (now: number) => {
      const simulation = world.current;
      if (!simulation) return;
      const elapsed = Math.min((now - last) / 1000, 0.1);
      last = now;
      accumulator += elapsed;
      while (accumulator >= 1 / 60) {
        simulation.step();
        accumulator -= 1 / 60;
      }
      setTime((value) => value + elapsed);

      drawScene(canvas.current, bodies.current);
      animation = requestAnimationFrame(tick);
    };
    animation = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animation);
  }, [ready, running, visible]);

  const impulse = () => {
    for (const [index, item] of bodies.current.entries()) {
      item.body.applyImpulse({ x: (index % 2 ? -1 : 1) * 1.5, y: 5.5, z: 0.5 }, true);
    }
    drawScene(canvas.current, bodies.current);
  };

  return (
    <section ref={section} aria-labelledby="physics-title" className="border-line border-t p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="physics-title" className="font-semibold text-lg">
            Bac à sable physique · Rapier
          </h2>
          <p className="mt-1 text-ink-muted text-sm">
            Des sphères dynamiques, de vraies collisions et une gravité réglable.
          </p>
        </div>
        <span className="font-mono text-xs tnum">t = {time.toFixed(2)} s</span>
      </div>
      <div className="mt-4 overflow-hidden rounded-lg border border-line-strong bg-[#0b1220]">
        <canvas
          ref={canvas}
          width={720}
          height={440}
          className="block h-auto w-full"
          role="img"
          aria-label={`Simulation Rapier de ${count} sphères rebondissantes`}
        />
      </div>
      {!ready && !error && (
        <p className="mt-3 text-ink-muted text-sm" role="status">
          Chargement du moteur physique WASM…
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-danger text-sm">
          Physique indisponible : {error}
        </p>
      )}
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div>
          <div className="flex justify-between text-sm">
            <label htmlFor="gravity">Gravité</label>
            <output>{gravity.toFixed(2)} m/s²</output>
          </div>
          <Slider
            label="Gravité verticale"
            value={gravity}
            min={-20}
            max={5}
            step={0.1}
            valueText={`${gravity.toFixed(2)} mètres par seconde au carré`}
            onChange={setGravity}
          />
        </div>
        <div>
          <div className="flex justify-between text-sm">
            <span>Nombre de sphères</span>
            <output>{count}</output>
          </div>
          <Slider label="Nombre de sphères" value={count} min={1} max={12} step={1} onChange={setCount} />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={running ? 'primary' : 'secondary'}
          disabled={!ready}
          onClick={() => setRunning((value) => !value)}
        >
          {running ? 'Pause' : 'Lancer la physique'}
        </Button>
        <Button size="sm" disabled={!ready} onClick={impulse}>
          <Zap size={15} aria-hidden="true" /> Impulse
        </Button>
        <Button size="sm" variant="ghost" disabled={!ready} onClick={() => resetBodies(count)}>
          <RotateCcw size={15} aria-hidden="true" /> Réinitialiser
        </Button>
      </div>
    </section>
  );
}
