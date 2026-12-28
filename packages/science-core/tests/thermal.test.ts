import { describe, expect, it } from 'vitest';
import { analyseThermique } from '../src/thermal';

const closeTo = (actual: number, expected: number, tolerance = 1e-6) =>
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance);

describe('conduction stationnaire', () => {
  it('calcule Rt, U et le flux d’une paroi monocouche', () => {
    const result = analyseThermique({
      surface: 10,
      insideTemp: 20,
      outsideTemp: 0,
      insideExchange: 10,
      outsideExchange: 25,
      layers: [{ material: 'concrete', conductivity: 2, thickness: 0.1, label: 'Béton' }],
    });
    // Rt = 1/10 + 0,1/2 + 1/25 = 0,1 + 0,05 + 0,04 = 0,19
    closeTo(result.totalResistance, 0.19);
    closeTo(result.uValue, 1 / 0.19);
    // Φ = S·ΔT/Rt = 10·20/0,19
    closeTo(result.flux, 200 / 0.19);
    // Tsi = Ti − Φ/(hᵢ·S) ; Tse = Te + Φ/(hₑ·S)
    closeTo(result.insideSurfaceTemp, 20 - 200 / 0.19 / (10 * 10));
    closeTo(result.outsideSurfaceTemp, 0 + 200 / 0.19 / (25 * 10));
    expect(result.steps.length).toBeGreaterThanOrEqual(6);
  });

  it('calcule la chute de température par couche', () => {
    const result = analyseThermique({
      surface: 5,
      insideTemp: 22,
      outsideTemp: -3,
      insideExchange: 8,
      outsideExchange: 20,
      layers: [
        { material: 'polystyrene', conductivity: 0.033, thickness: 0.08, label: 'PSE' },
        { material: 'brick', conductivity: 0.72, thickness: 0.2, label: 'Brique' },
      ],
    });
    const totalDrop = result.insideSurfaceTemp - result.outsideSurfaceTemp;
    const summed = result.drops.reduce((total, drop) => total + drop.drop, 0);
    // Les chutes de couches + les chutes aux films d’échange donnent la chute totale.
    const filmDrops = totalDrop * ((1 / 8 + 1 / 20) / (1 / 8 + 1 / 20 + 0.08 / 0.033 + 0.2 / 0.72));
    closeTo(summed + filmDrops, totalDrop, 1e-6);
    // Le PSE a la plus grande résistance : la plus grande chute de température.
    const pseDrop = result.drops[0]?.drop ?? 0;
    const brickDrop = result.drops[1]?.drop ?? 0;
    expect(pseDrop).toBeGreaterThan(brickDrop);
    expect(result.samples.length).toBeGreaterThanOrEqual(4);
  });

  it('refuse une épaisseur nulle sans calculer de faux flux', () => {
    expect(() =>
      analyseThermique({
        surface: 10,
        insideTemp: 20,
        outsideTemp: 0,
        insideExchange: 8,
        outsideExchange: 20,
        layers: [{ material: 'wood', conductivity: 0.12, thickness: 0, label: 'Bois' }],
      }),
    ).toThrow();
  });
});
