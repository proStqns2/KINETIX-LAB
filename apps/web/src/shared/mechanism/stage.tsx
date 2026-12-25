import type { MechanismDef, Params } from '@kinetix/domain-kinematics';
import { Button, Slider } from '@kinetix/ui';
import { JointGraph, KinematicSchematic } from '@kinetix/viz';
import { Pause, Play } from 'lucide-react';
import { type ReactNode, type RefObject, useRef } from 'react';
import { formatValue } from '@/lib/format';
import { useLab } from '@/store/lab';
import { type Playback, usePlayback } from './use-playback';
import { useSize } from './use-size';

export type StageView = 'schema' | 'graphe';

interface StageProps {
  def: MechanismDef;
  params: Params;
  view?: StageView;
  svgRef?: RefObject<SVGSVGElement | null>;
  className?: string;
  /** Reçoit la position courante : grandeurs, exports. */
  children?: (q: number) => ReactNode;
}

/** Schéma animé à l'échelle de son conteneur, avec sa commande de position. */
export function MechanismStage({ def, params, view = 'schema', svgRef, className, children }: StageProps) {
  const grid = useLab((state) => state.grid);
  const area = useRef<HTMLDivElement>(null);
  const size = useSize(area);
  const driver = def.driver(params);
  const playback = usePlayback(driver, area);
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
              title={`Schéma cinématique : ${def.name}`}
            />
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
      {driver.max > driver.min && !problem && view === 'schema' && (
        <Transport def={def} params={params} playback={playback} />
      )}
      {children?.(playback.q)}
    </div>
  );
}

function Transport({ def, params, playback }: { def: MechanismDef; params: Params; playback: Playback }) {
  const driver = def.driver(params);
  const value = formatValue(Math.round(playback.q), driver.unit);
  return (
    <div className="flex items-center gap-3 border-line border-t bg-surface px-3 py-1.5">
      <Button
        variant="ghost"
        size="icon"
        aria-label={playback.playing ? "Mettre l'animation en pause" : "Lancer l'animation"}
        onClick={() => playback.setPlaying(!playback.playing)}
      >
        {playback.playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
      </Button>
      <Slider
        label={driver.label}
        valueText={value}
        value={playback.q}
        min={driver.min}
        max={driver.max}
        step={(driver.max - driver.min) / 360}
        onChange={playback.seek}
      />
      <span className="w-24 shrink-0 text-right font-mono text-ink-muted text-sm tnum" title={driver.label}>
        {driver.symbol} = {value}
      </span>
    </div>
  );
}
