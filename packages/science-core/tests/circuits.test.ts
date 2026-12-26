import { describe, expect, it } from 'vitest';
import { analyseCircuit } from '../src/circuits';
import { transferAt } from '../src/frequency';

const closeTo = (actual: number, expected: number, tolerance = 1e-6) =>
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance);

describe('paillasse électrique déterministe', () => {
  it('calcule Thévenin et Norton d’un pont diviseur', () => {
    const result = analyseCircuit({
      kind: 'divider',
      voltage: 12,
      resistance: 1000,
      resistance2: 2000,
      frequency: 50,
    });
    closeTo(result.equivalent.voltage, 8);
    closeTo(result.equivalent.resistance ?? Number.NaN, 2000 / 3);
    closeTo(result.equivalent.current.re, 0.012);
    closeTo(result.power.active, 0.048);
    closeTo(result.power.powerFactor ?? Number.NaN, 1);
  });

  it('calcule l’impédance, les puissances et le facteur de puissance d’un RC', () => {
    const result = analyseCircuit({
      kind: 'rc-low',
      voltage: 5,
      resistance: 1000,
      capacitance: 0.000001,
      frequency: 1 / (2 * Math.PI * 1000 * 0.000001),
    });
    closeTo(result.impedance.re, 1000);
    closeTo(result.impedance.im, -1000);
    closeTo(result.power.active, 0.0125);
    closeTo(result.power.reactive, -0.0125);
    closeTo(result.power.phaseDeg, -45);
    closeTo(result.power.powerFactor ?? Number.NaN, Math.SQRT1_2);
    closeTo(result.bandwidth ?? Number.NaN, 1000);
  });

  it('retrouve la résonance série et le gain unitaire à ω₀', () => {
    const result = analyseCircuit({
      kind: 'rlc-band',
      voltage: 10,
      resistance: 20,
      inductance: 0.1,
      capacitance: 0.00001,
      frequency: 1000 / (2 * Math.PI),
    });
    closeTo(result.resonanceOmega ?? Number.NaN, 1000);
    closeTo(result.qualityFactor ?? Number.NaN, 5);
    closeTo(result.bandwidth ?? Number.NaN, 200);
    closeTo(result.impedance.re, 20);
    closeTo(result.impedance.im, 0);
    closeTo(result.power.active, 5);
    closeTo(result.power.reactive, 0);
  });

  it('calcule la coupure exacte d’un RLC passe-bas et la résonance parallèle', () => {
    const lowPass = analyseCircuit({
      kind: 'rlc-low',
      voltage: 10,
      resistance: 20,
      inductance: 0.1,
      capacitance: 0.00001,
      frequency: 1000 / (2 * Math.PI),
    });
    const cutoff = lowPass.bandwidth ?? Number.NaN;
    const response = transferAt(lowPass.transfer, cutoff);
    closeTo(20 * Math.log10(Math.hypot(response.re, response.im)), -20 * Math.log10(Math.SQRT2), 0.000001);
    closeTo(lowPass.margins.cutoffOmega ?? Number.NaN, cutoff, 2);

    const parallel = analyseCircuit({
      kind: 'rlc-parallel',
      voltage: 10,
      resistance: 100,
      inductance: 0.1,
      capacitance: 0.00001,
      frequency: 1000 / (2 * Math.PI),
    });
    closeTo(parallel.impedance.re, 100);
    closeTo(parallel.impedance.im, 0);
    closeTo(parallel.qualityFactor ?? Number.NaN, 1);
    closeTo(parallel.bandwidth ?? Number.NaN, 1000);
    closeTo(parallel.power.active, 1);
  });
});
