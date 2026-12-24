import { describe, expect, it } from 'vitest';
import { colorValue, THEMES, type ThemeId } from '../src/index';

type Name = Parameters<typeof colorValue>[1];

const luminance = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (theme: ThemeId, a: Name, b: Name): number => {
  const [x, y] = [luminance(colorValue(theme, a)), luminance(colorValue(theme, b))];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

const TEXT: Name[] = ['ink', 'ink-muted', 'ink-faint', 'accent-ink', 'ok', 'warn', 'danger', 'spark'];
const SURFACES: Name[] = ['canvas', 'sunken', 'surface', 'elevated'];
const GRAPHICS: Name[] = [
  'line-strong',
  'accent',
  'solid-0',
  'solid-1',
  'solid-2',
  'solid-3',
  'solid-4',
  'solid-5',
  'solid-6',
];

describe.each(THEMES)('contraste WCAG AA : thème %s', (theme) => {
  it.each(TEXT.flatMap((t) => SURFACES.map((s) => [t, s] as const)))('texte %s sur %s ≥ 4,5', (t, s) => {
    expect(contrast(theme, t, s)).toBeGreaterThanOrEqual(4.5);
  });
  it.each(GRAPHICS.flatMap((g) => (['canvas', 'surface'] as Name[]).map((s) => [g, s] as const)))(
    'graphique %s sur %s ≥ 3',
    (g, s) => {
      expect(contrast(theme, g, s)).toBeGreaterThanOrEqual(3);
    },
  );
  it('texte des boutons pleins ≥ 4,5', () => {
    expect(contrast(theme, 'on-accent', 'accent-fill')).toBeGreaterThanOrEqual(4.5);
    expect(contrast(theme, 'on-accent', 'accent-fill-hover')).toBeGreaterThanOrEqual(4.5);
  });
});
