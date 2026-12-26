import { describe, expect, it } from 'vitest';
import { DEFAULT_MODEL } from './model';
import { RENDER_VIEW_SIZE, renderFrame } from './render-frame';
import { parseScadModel } from './scad';

describe('cadrage du viewport Three.js', () => {
  it('réduit un modèle en millimètres sans changer ses dimensions', () => {
    const model = parseScadModel('translate([100, 50, -20]) cube([80, 40, 20], center = true);');
    const frame = renderFrame(model, false);

    expect(frame.scale).toBeCloseTo(RENDER_VIEW_SIZE / 80);
    expect(frame.center[0]).toBeCloseTo(100);
    expect(frame.center[1]).toBeCloseTo(50);
    expect(frame.center[2]).toBeCloseTo(-20);
    expect(model.parts[0]?.dimensions?.width).toBe(80);
  });

  it('conserve un cadrage sûr pour le modèle de démonstration et une scène vide', () => {
    expect(renderFrame(DEFAULT_MODEL, false).scale).toBeGreaterThan(0);
    expect(renderFrame({ ...DEFAULT_MODEL, parts: [] }, false)).toEqual({ center: [0, 0, 0], scale: 1 });
  });
});
