import { describe, expect, it } from 'vitest';
import { DEFAULT_PREFERENCES, MOTION_LABELS, MOTION_PREFERENCES } from './preferences';

describe('préférences du laboratoire', () => {
  it('conserve un comportement compatible par défaut', () => {
    expect(DEFAULT_PREFERENCES).toEqual({ motion: 'system', grid: true });
    expect(MOTION_PREFERENCES).toHaveLength(3);
    for (const preference of MOTION_PREFERENCES) expect(MOTION_LABELS[preference].length).toBeGreaterThan(0);
  });
});
