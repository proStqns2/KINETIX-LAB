import type { MechanismDef, Params, Space } from '@kinetix/domain-kinematics';
import { Button, Slider } from '@kinetix/ui';
import {
  Cartouche,
  type CartoucheData,
  DEFAULT_LAYERS,
  JointGraph,
  KinematicSchematic,
  type LayerVisibility,
  type ProjectionKind,
} from '@kinetix/viz';
import { Pause, Play } from 'lucide-react';
import { lazy, type ReactNode, type RefObject, Suspense, useMemo, useRef, useState } from 'react';
import { formatValue } from '@/lib/format';
import { useLab } from '@/store/lab';
import { useMobility } from './use-model';
import { type Playback, usePlayback } from './use-playback';
import { useSize } from './use-size';

const MechanismProjection = lazy(() =>
  import('@kinetix/viz/projection').then((module) => ({ default: module.MechanismProjection })),
);

export type StageView = 'schema' | 'graphe' | 'projection';

interface StageProps {
  def: MechanismDef;
  params: Params;
  view?: StageView;
  projection?: ProjectionKind;
  layers?: LayerVisibility;
  cartouche?: CartoucheData;
  analysisSpace?: Space;
  svgRef?: RefObject<SVGSVGElement | null>;
  className?: string;
  /** Reçoit la position courante : grandeurs, exports. */
  children?: (q: number) => ReactNode;
}

/** Schéma animé à l'échelle de son conteneur, avec sa commande de position. */
export function MechanismStage({
  def,
  params,
  view = 'schema',
  projection = 'face',
  layers = DEFAULT_LAYERS,
  cartouche,
  analysisSpace = def.space,
  svgRef,
  className,
  children,
}: StageProps) {
  const grid = useLab((state) => state.grid);
  const area = useRef<HTMLDivElement>(null);
  const size = useSize(area);
  const driver = def.driver(params);
  const mobility = useMobility(def, params, analysisSpace);
  const playback = usePlayback(driver, area);
  const derivedCartouche = useMemo<CartoucheData | undefined>(() => {
    if (!mobility) return undefined;
    return {
      name: def.name,
      space: analysisSpace,
      gamma: mobility.gamma,
      Ns: mobility.S,
      Es: mobility.Ec,
      rank: mobility.rc,
      mobility: mobility.m,
      hyperstatic: mobility.h,
      formula: mobility.grubler,
      pose: playback.q,
      poseUnit: driver.unit,
    };
  }, [mobility, def.name, analysisSpace, playback.q, driver.unit]);
  const shownCartouche = cartouche ?? derivedCartouche;
  const problem = def.check(params);
  const compact = (size?.width ?? 0) < 620;

  return (
    <div className="flex min-h-0 min-w-0 flex-col">
      <div
        ref={area}
        className={`relative overflow-hidden bg-surface ${grid ? 'dot-grid' : ''} ${className ?? 'h-[26rem]'}`}
      >
        {problem ? (
          <p
            role="alert"
            className="absolute inset-x-6 top-1/2 mx-auto max-w-md -translate-y-1/2 text-center text-warn"
          >
            {problem}
          </p>
        ) : (
          size &&
          (view === 'schema' ? (
            <KinematicSchematic
              def={def}
              params={params}
              q={playback.q}
              {...size}
              svgRef={svgRef}
              labels={compact ? 'short' : 'full'}
              padding={compact ? 34 : 60}
              layers={layers}
              cartouche={shownCartouche}
              title={`Schéma cinématique : ${def.name}`}
            />
          ) : view === 'projection' ? (
            <Suspense
              fallback={
                <p role="status" className="p-6 text-ink-muted">
                  Chargement de la projection…
                </p>
              }
            >
              <MechanismProjection
                def={def}
                params={params}
                q={playback.q}
                {...size}
                svgRef={svgRef}
                projection={projection}
                layers={layers}
                cartouche={
                  shownCartouche ? (
                    <Cartouche data={shownCartouche} x={8} y={size.height - 74} width={size.width - 16} />
                  ) : undefined
                }
                title={`Projection ${projection} : ${def.name}`}
              />
            </Suspense>
          ) : (
            <JointGraph
              mechanism={def.at(params, playback.q)}
              {...size}
              svgRef={svgRef}
              title={`Graphe des liaisons : ${def.name}`}
            />
          ))
        )}
      </div>
      {driver.max > driver.min && !problem && <Transport def={def} params={params} playback={playback} />}
      {children?.(playback.q)}
    </div>
  );
}

function Transport({ def, params, playback }: { def: MechanismDef; params: Params; playback: Playback }) {
  const driver = def.driver(params);
  const [radians, setRadians] = useState(false);
  const angular = driver.unit === '°';
  const shown = radians && angular ? (playback.q * Math.PI) / 180 : playback.q;
  const unit = radians && angular ? 'rad' : driver.unit;
  const value = formatValue(Number(shown.toFixed(4)), unit);
  const delta = angular ? 5 : (driver.max - driver.min) / 72;
  const displayedDelta = radians && angular ? (delta * Math.PI) / 180 : delta;
  const stepLabel = (sign: '−' | '+') => `${sign}${formatValue(Number(displayedDelta.toFixed(4)), unit)}`;
  return (
    <div className="flex flex-wrap items-center gap-2 border-line border-t bg-surface px-3 py-2">
      <Button
        variant="ghost"
        size="icon"
        aria-label={playback.playing ? "Mettre l'animation en pause" : "Lancer l'animation"}
        onClick={() => playback.setPlaying(!playback.playing)}
      >
        {playback.playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
      </Button>
      <Button size="sm" variant="ghost" aria-label="Réinitialiser la simulation" onClick={playback.reset}>
        Réinitialiser
      </Button>
      <Button size="sm" variant="ghost" onClick={() => playback.step(-delta)}>
        {stepLabel('−')}
      </Button>
      <Button size="sm" variant="ghost" onClick={() => playback.step(delta)}>
        {stepLabel('+')}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        aria-pressed={radians}
        onClick={() => setRadians((value) => !value)}
        disabled={!angular}
      >
        {radians ? 'rad' : 'deg'}
      </Button>
      <label className="text-ink-muted text-xs" htmlFor="playback-speed">
        Vitesse
      </label>
      <select
        id="playback-speed"
        value={playback.speed}
        className="h-9 rounded-md border border-line-strong bg-sunken px-2 text-sm text-ink"
        onChange={(event) => playback.setSpeed(Number(event.currentTarget.value))}
      >
        {[0.25, 0.5, 1, 2].map((speed) => (
          <option key={speed} value={speed}>
            {speed}x
          </option>
        ))}
      </select>
      <Slider
        label={driver.label}
        valueText={value}
        value={playback.q}
        min={driver.min}
        max={driver.max}
        step={(driver.max - driver.min) / 360}
        onChange={playback.seek}
      />
      <span className="w-28 shrink-0 text-right font-mono text-ink-muted text-sm tnum" title={driver.label}>
        {driver.symbol} = {value}
      </span>
    </div>
  );
}
