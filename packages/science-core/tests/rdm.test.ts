import { describe, expect, it } from 'vitest';
import { analyseBeam, BEAM_PRESETS, sectionProperties } from '../src/rdm';

const closeTo = (actual: number, expected: number, tolerance = 1e-6) =>
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance);

describe('poutres Euler-Bernoulli', () => {
  it('calcule la section rectangle I = b·h³/12', () => {
    const section = sectionProperties({
      section: 'rect',
      support: 'console',
      load: 'point',
      length: 1,
      young: 200e9,
      elasticLimit: 235e6,
      loadValue: 1000,
      width: 0.05,
      height: 0.1,
    });
    closeTo(section.inertia, (0.05 * 0.1 ** 3) / 12);
    closeTo(section.area, 0.005);
    closeTo(section.extremeFiber, 0.05);
  });

  it('calcule le tube à paroi mince par différence de I', () => {
    const section = sectionProperties({
      section: 'tube',
      support: 'appuyee',
      load: 'point',
      length: 1,
      young: 210e9,
      elasticLimit: 355e6,
      loadValue: 1000,
      outerDiameter: 0.08,
      innerDiameter: 0.06,
    });
    closeTo(section.inertia, (Math.PI * (0.08 ** 4 - 0.06 ** 4)) / 64);
    closeTo(section.area, (Math.PI * (0.08 ** 2 - 0.06 ** 2)) / 4);
  });

  it('calcule la flèche, le moment et la contrainte d’une console', () => {
    const analysis = analyseBeam(
      BEAM_PRESETS.find((item) => item.id === 'console-acier')?.spec ??
        BEAM_PRESETS[0]?.spec ??
        (() => {
          throw new Error('Catalogue vide');
        })(),
    );
    // Console, charge en bout : Mmax = F·L ; σmax = Mmax·c/I ; vmax = F·L³/(3EI)
    const { length, loadValue, young } = analysis.spec;
    const I = analysis.section.inertia;
    closeTo(analysis.maxMoment, loadValue * length);
    closeTo(analysis.maxStress, (loadValue * length * analysis.section.extremeFiber) / I);
    closeTo(analysis.maxDeflection, (loadValue * length ** 3) / (3 * young * I));
    closeTo(analysis.deflectionPosition, length);
    expect(analysis.samples).toHaveLength(41);
    expect(analysis.samples[0]).toEqual({ x: 0, deflection: 0, moment: analysis.maxMoment });
    expect(analysis.safetyFactor).toBeGreaterThan(0);
    expect(analysis.steps.length).toBeGreaterThanOrEqual(6);
  });

  it('calcule le moment maximal d’une poutre appuyée à charge uniforme', () => {
    const analysis = analyseBeam(
      BEAM_PRESETS.find((item) => item.id === 'appuyee-alu')?.spec ??
        BEAM_PRESETS[0]?.spec ??
        (() => {
          throw new Error('Catalogue vide');
        })(),
    );
    const { length, loadValue } = analysis.spec;
    closeTo(analysis.maxMoment, (loadValue * length ** 2) / 8);
    closeTo(analysis.deflectionPosition, length / 2);
    closeTo(
      analysis.maxDeflection,
      (5 * loadValue * length ** 4) / (384 * analysis.spec.young * analysis.section.inertia),
    );
  });

  it('refuse une section invalide sans calculer de faux résultat', () => {
    expect(() =>
      sectionProperties({
        section: 'tube',
        support: 'appuyee',
        load: 'point',
        length: 1,
        young: 210e9,
        elasticLimit: 355e6,
        loadValue: 1,
        outerDiameter: 0.06,
        innerDiameter: 0.08,
      }),
    ).toThrow();
  });
});
