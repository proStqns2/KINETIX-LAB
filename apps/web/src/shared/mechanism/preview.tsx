import type { MechanismDef, Params } from '@kinetix/domain-kinematics';
import { JointGraph, KinematicSchematic } from '@kinetix/viz';
import type { RefObject } from 'react';
import { useLab } from '@/store/lab';

export type PreviewView = 'schema' | 'graphe';

interface MechanismPreviewProps {
  def: MechanismDef;
  params: Params;
  q: number;
  view?: PreviewView;
  svgRef?: RefObject<SVGSVGElement | null>;
  className?: string;
  width?: number;
  height?: number;
}

/** Aperçu autonome et redimensionnable, utilisé par les nouveaux ateliers. */
export function MechanismPreview({
  def,
  params,
  q,
  view = 'schema',
  svgRef,
  className = '',
  width = 720,
  height = 420,
}: MechanismPreviewProps) {
  const grid = useLab((state) => state.grid);
  const title = view === 'schema' ? `Schéma cinématique : ${def.name}` : `Graphe des liaisons : ${def.name}`;
  return (
    <div className={`min-w-0 overflow-hidden bg-surface ${grid ? 'dot-grid' : ''} ${className}`}>
      {view === 'schema' ? (
        <KinematicSchematic
          def={def}
          params={params}
          q={q}
          width={width}
          height={height}
          svgRef={svgRef}
          labels="full"
          padding={54}
          title={title}
        />
      ) : (
        <JointGraph
          mechanism={def.at(params, q)}
          width={width}
          height={height}
          svgRef={svgRef}
          title={title}
        />
      )}
    </div>
  );
}
