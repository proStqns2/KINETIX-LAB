import tokens from '../tokens.json';

export const THEMES = ['studio', 'cathedrale'] as const;
export type ThemeId = (typeof THEMES)[number];

type Palette = keyof Omit<typeof tokens.theme.studio, '$type'>;

export const colorValue = (theme: ThemeId, name: Palette): string => tokens.theme[theme][name].$value;

/** Nombre de couleurs distinctes pour les classes d'équivalence, bâti (0) compris. */
export const SOLID_COLORS = 7;
export const solidColor = (index: number): string =>
  index === 0 ? 'var(--k-solid-0)' : `var(--k-solid-${((index - 1) % (SOLID_COLORS - 1)) + 1})`;
