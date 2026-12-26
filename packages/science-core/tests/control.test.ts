import { describe, expect, it } from 'vitest';
import { analyseControl, closedLoop, DEFAULT_CONTROL_CONFIG } from '../src/control';
import { frequencyResponse, logFrequencies, stabilityMargins, transferAt } from '../src/frequency';

const closeTo = (actual: number, expected: number, tolerance = 1e-6) =>
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance);

describe('moteur SLCI déterministe', () => {
  it('calcule la boucle fermée et la réponse RK4 du premier ordre', () => {
    const result = analyseControl({
      ...DEFAULT_CONTROL_CONFIG,
      system: 'first-order',
      omega0: 2,
      controller: 'none',
      duration: 1,
      dt: 0.001,
    });
    const sample = result.samples.find((item) => Math.abs(item.t - 1) < 1e-9);
    expect(sample).toBeDefined();
    closeTo(sample?.y ?? Number.NaN, 0.5 * (1 - Math.exp(-4)), 0.00001);
    closeTo(result.metrics.finalValue, 0.5 * (1 - Math.exp(-4)), 0.00001);
    expect(result.metrics.finite).toBe(true);
  });

  it('conserve le gain statique de la boucle avec un correcteur P', () => {
    const result = analyseControl({
      ...DEFAULT_CONTROL_CONFIG,
      system: 'second-order',
      gain: 1,
      omega0: 2,
      damping: 0.8,
      controller: 'P',
      kp: 1,
      duration: 20,
      dt: 0.005,
    });
    closeTo(result.metrics.finalValue, 0.5, 0.002);
    expect(result.metrics.overshootPct !== null).toBe(true);
  });

  it('construit les correcteurs PI, PD et PID sans approximation', () => {
    const config = { ...DEFAULT_CONTROL_CONFIG, controller: 'PID' as const, kp: 2, ki: 3, kd: 4 };
    const loops = closedLoop(config);
    expect(loops.tracking.numerator.length).toBeGreaterThan(0);
    expect(loops.tracking.denominator.length).toBeGreaterThan(0);
    expect(() => analyseControl({ ...config, controller: 'PI', duration: 1, dt: 0.01 })).not.toThrow();
  });

  it('retrouve le point à −3 dB et la phase d’un filtre du premier ordre', () => {
    const transfer = { numerator: [1], denominator: [1, 1] };
    const value = transferAt(transfer, 1);
    closeTo(Math.hypot(value.re, value.im), Math.SQRT1_2);
    closeTo((Math.atan2(value.im, value.re) * 180) / Math.PI, -45);
    const points = frequencyResponse(transfer, [0.01, 0.1, 1, 10, 100]);
    const margins = stabilityMargins(points);
    closeTo(margins.cutoffOmega ?? Number.NaN, 1, 0.02);
    expect(margins.gainCrossingOmega).toBeNull();
    expect(margins.phaseMarginDeg).toBeNull();
  });

  it('calcule les marges analytiques d’une boucle du troisième ordre', () => {
    const transfer = { numerator: [10], denominator: [1, 3, 3, 1] };
    const margins = stabilityMargins(frequencyResponse(transfer, logFrequencies(0.1, 10, 2000)));
    const gainOmega = Math.sqrt(10 ** (2 / 3) - 1);
    closeTo(margins.gainCrossingOmega ?? Number.NaN, gainOmega, 0.01);
    closeTo(margins.phaseMarginDeg ?? Number.NaN, 180 - 3 * Math.atan(gainOmega) * (180 / Math.PI), 0.2);
    closeTo(margins.gainMarginDb ?? Number.NaN, -20 * Math.log10(10 / 8), 0.1);
  });
});
