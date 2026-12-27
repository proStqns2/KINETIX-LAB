/**
 * Primitives mathématiques du mouvement, sans dépendance : les composants
 * n'embarquent aucune bibliothèque d'animation.
 */

export const clamp = (value: number, min = 0, max = 1): number =>
  Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;

export const lerp = (from: number, to: number, progress: number): number =>
  from + (to - from) * clamp(progress);

/** Approximation de sortie cubique, identique à la courbe CSS --k-ease-out. */
export const easeOutCubic = (progress: number): number => 1 - (1 - clamp(progress)) ** 3;

export const easeInOutCubic = (progress: number): number => {
  const t = clamp(progress);
  return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
};

/** Rebond amorti : dépasse légèrement la cible puis se stabilise. */
export const easeOutBack = (progress: number, overshoot = 1.70158): number => {
  const t = clamp(progress) - 1;
  return 1 + (overshoot + 1) * t ** 3 + overshoot * t ** 2;
};

export interface SpringStep {
  value: number;
  velocity: number;
}

/**
 * Un pas de ressort amorti (semi-implicite) : stable pour dt ≤ 1/30 s.
 * `stiffness` élevée = mouvement nerveux, `damping` élevé = pas de rebond.
 */
export const springStep = (
  state: SpringStep,
  target: number,
  deltaSeconds: number,
  stiffness = 180,
  damping = 22,
): SpringStep => {
  const dt = clamp(deltaSeconds, 0, 1 / 30);
  const acceleration = (target - state.value) * stiffness - state.velocity * damping;
  const velocity = state.velocity + acceleration * dt;
  return { value: state.value + velocity * dt, velocity };
};

/** Vrai quand le ressort est considéré au repos (moins de 0,1 % d'écart). */
export const isSpringSettled = (state: SpringStep, target: number): boolean =>
  Math.abs(target - state.value) < Math.abs(target || 1) * 1e-3 && Math.abs(state.velocity) < 1e-3;

/** Délai d'entrée d'un élément de liste, plafonné pour rester fluide. */
export const staggerDelay = (index: number, step = 55, max = 440): number =>
  Math.max(0, Math.min(max, Math.round(index) * step));

/** Position relative d'un pointeur dans un élément, en pourcentage borné. */
export const pointerPercent = (position: number, size: number): number =>
  size <= 0 ? 50 : clamp((position / size) * 100, 0, 100);

/** Inclinaison douce d'une carte, bornée à ±maxDegrés. */
export const tiltDegrees = (position: number, size: number, maxDegrees = 7): number => {
  if (size <= 0) return 0;
  const ratio = clamp(position / size, 0, 1) * 2 - 1;
  return -ratio * maxDegrees;
};

/** Formatage d'un nombre animé avec chiffres tabulaires et séparateurs. */
export const formatAnimatedNumber = (
  value: number,
  options: { decimals?: number; unit?: string; locale?: string } = {},
): string => {
  const decimals = options.decimals ?? 0;
  const safe = Number.isFinite(value) ? value : 0;
  const body = safe.toLocaleString(options.locale ?? 'fr-FR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return options.unit ? `${body} ${options.unit}` : body;
};
