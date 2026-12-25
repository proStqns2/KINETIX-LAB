export const MOTION_PREFERENCES = ['system', 'reduced', 'full'] as const;
export type MotionPreference = (typeof MOTION_PREFERENCES)[number];

export const DEFAULT_PREFERENCES = {
  motion: 'system',
  grid: true,
} as const satisfies { motion: MotionPreference; grid: boolean };

export const MOTION_LABELS: Readonly<Record<MotionPreference, string>> = {
  system: 'Suivre le système',
  reduced: 'Réduire les animations',
  full: 'Autoriser les animations',
};
