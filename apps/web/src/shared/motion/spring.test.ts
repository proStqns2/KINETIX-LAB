import { describe, expect, it } from 'vitest';
import {
  clamp,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  formatAnimatedNumber,
  isSpringSettled,
  lerp,
  pointerPercent,
  springStep,
  staggerDelay,
  tiltDegrees,
} from './spring';

describe('primitives de mouvement', () => {
  it('borne et interpole sans dépasser les bornes', () => {
    expect(clamp(1.4)).toBe(1);
    expect(clamp(-3)).toBe(0);
    expect(clamp(Number.NaN)).toBe(0);
    expect(lerp(0, 100, 0.25)).toBe(25);
    expect(lerp(10, 20, 4)).toBe(20);
  });

  it('respecte les courbes d’accélération attendues', () => {
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutCubic(0.5)).toBeGreaterThan(0.5);
    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5, 5);
    // Le rebond dépasse la cible avant de revenir : c'est ce qui donne l'effet ressort.
    expect(easeOutBack(0.75)).toBeGreaterThan(1);
    expect(easeOutBack(1)).toBeCloseTo(1, 5);
  });

  it('fait converger un ressort amorti vers sa cible', () => {
    let state = { value: 0, velocity: 0 };
    for (let step = 0; step < 240; step += 1) state = springStep(state, 100, 1 / 60);
    expect(state.value).toBeGreaterThan(99.5);
    expect(state.value).toBeLessThan(100.5);
    expect(isSpringSettled(state, 100)).toBe(true);
  });

  it('stabilise un grand pas de temps au lieu d’exploser', () => {
    let state = { value: 0, velocity: 0 };
    for (let step = 0; step < 120; step += 1) state = springStep(state, 10, 2);
    expect(Number.isFinite(state.value)).toBe(true);
    expect(Math.abs(state.value)).toBeLessThan(1000);
  });

  it('borne les décalages de liste et les positions de pointeur', () => {
    expect(staggerDelay(0)).toBe(0);
    expect(staggerDelay(3, 55)).toBe(165);
    expect(staggerDelay(50, 55, 440)).toBe(440);
    expect(pointerPercent(50, 100)).toBe(50);
    expect(pointerPercent(-20, 100)).toBe(0);
    expect(pointerPercent(200, 100)).toBe(100);
    expect(pointerPercent(10, 0)).toBe(50);
  });

  it('incline une carte dans le sens inverse du pointeur', () => {
    expect(tiltDegrees(0, 100, 8)).toBeCloseTo(8, 5);
    expect(tiltDegrees(50, 100, 8)).toBeCloseTo(0, 5);
    expect(tiltDegrees(100, 100, 8)).toBeCloseTo(-8, 5);
    expect(tiltDegrees(10, 0)).toBe(0);
  });

  it('formate un compteur animé en français', () => {
    // Intl utilise une espace fine insécable comme séparateur de milliers en français.
    expect(formatAnimatedNumber(4879.24, { decimals: 1 })).toBe('4\u202f879,2');
    expect(formatAnimatedNumber(12, { unit: '%' })).toBe('12 %');
    expect(formatAnimatedNumber(Number.POSITIVE_INFINITY)).toBe('0');
  });
});
