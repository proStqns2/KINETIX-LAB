import { analyzeDefinition, defaultParams, findMechanism } from '@kinetix/domain-kinematics';
import { Cartouche, DEFAULT_LAYERS } from '@kinetix/viz';
import { MechanismProjection } from '@kinetix/viz/projection';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

const def =
  findMechanism('bielle-manivelle') ??
  (() => {
    throw new Error('Mécanisme de test absent');
  })();
const params = defaultParams(def);
const mobility = analyzeDefinition(def, params, 'plan').generic;
const cartouche = (
  <Cartouche
    data={{
      name: def.name,
      space: 'plan',
      gamma: mobility.gamma,
      Ns: mobility.S,
      Es: mobility.Ec,
      rank: mobility.rc,
      mobility: mobility.m,
      hyperstatic: mobility.h,
      formula: mobility.grubler,
      pose: 0,
      poseUnit: '°',
    }}
    x={8}
    y={326}
    width={784}
  />
);

function render(layers = DEFAULT_LAYERS, projection: 'face' | 'dessus' | 'droite' | 'iso' = 'iso') {
  return renderToStaticMarkup(
    <MechanismProjection
      def={def}
      params={params}
      q={0}
      width={800}
      height={400}
      projection={projection}
      layers={layers}
      cartouche={cartouche}
      title="Projection de test"
    />,
  );
}

describe('projections du stage SI-Spark', () => {
  it.each(['face', 'dessus', 'droite', 'iso'] as const)('calcule la vue %s', (projection) => {
    const html = render(DEFAULT_LAYERS, projection);
    expect(html).toContain(`data-projection="${projection}"`);
    expect(html).toContain('data-joint=');
    expect(html).toContain('data-cartouche="true"');
    expect(html).toContain('Grübler');
  });

  it('masque les calques demandés sans modifier le solveur', () => {
    const html = render({
      ...DEFAULT_LAYERS,
      liaisons: false,
      axes: false,
      cotes: false,
      cartouche: false,
    });
    expect(html).not.toContain('data-joint=');
    expect(html).not.toContain('stroke-dasharray');
    expect(html).not.toContain('data-cartouche=');
    expect(html).not.toContain(' · pivot');
  });
});
