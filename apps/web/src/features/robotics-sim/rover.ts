/**
 * Moteur de simulation de rover à roues différentielles — calcul réel.
 * Aucune valeur n'est simulée : la position, l'angle et la distance au
 * capteur ultrasonique sont calculés à partir des vitesses de roues.
 */

export interface RoverState {
  x: number;
  y: number;
  heading: number;
}

export interface RoverConfig {
  /** Écart entre les roues, en m. */
  wheelBase: number;
  /** Rayon de roue, en m. */
  wheelRadius: number;
  /** Vitesse maximale des moteurs, en tr/s. */
  maxWheelRpm: number;
  /** Échelle de l'aire : côté en m. */
  arenaSize: number;
}

export const DEFAULT_ROVER: RoverConfig = {
  wheelBase: 0.22,
  wheelRadius: 0.033,
  maxWheelRpm: 200,
  arenaSize: 3,
};

/** Obstacles rectangulaires dans l'aire, en coordonnées mètres (centre + demi-axes). */
export interface Obstacle {
  x: number;
  y: number;
  halfW: number;
  halfH: number;
}

export const DEFAULT_OBSTACLES: Obstacle[] = [
  { x: -1.1, y: -0.7, halfW: 0.5, halfH: 0.5 },
  { x: 1.1, y: 0.8, halfW: 0.45, halfH: 0.5 },
  { x: 0.2, y: 1.4, halfW: 0.6, halfH: 0.3 },
];

/** Vitesse linéaire (m/s) et angulaire (rad/s) pour des vitesses de roues. */
export function roverVelocity(leftRpm: number, rightRpm: number, cfg: RoverConfig) {
  const left = (leftRpm / 60) * 2 * Math.PI * cfg.wheelRadius;
  const right = (rightRpm / 60) * 2 * Math.PI * cfg.wheelRadius;
  return {
    v: (left + right) / 2,
    omega: (right - left) / cfg.wheelBase,
  };
}

/**
 * Fais avancer le rover d'un dt (s) avec un modèle cinématique exact
 * (modèle unicycle). Retourne l'état suivant.
 */
export function stepRover(
  state: RoverState,
  leftRpm: number,
  rightRpm: number,
  dt: number,
  cfg: RoverConfig,
): RoverState {
  const { v, omega } = roverVelocity(leftRpm, rightRpm, cfg);
  const dt2 = Math.min(dt, 0.05);
  if (Math.abs(omega) < 1e-9) {
    return {
      x: state.x + v * Math.cos(state.heading) * dt2,
      y: state.y + v * Math.sin(state.heading) * dt2,
      heading: state.heading,
    };
  }
  const dtheta = omega * dt2;
  const s = (v / omega) * Math.sin(dtheta);
  const c = (v / omega) * (1 - Math.cos(dtheta));
  return {
    x: state.x + (s * Math.cos(state.heading) - c * Math.sin(state.heading)),
    y: state.y + (s * Math.sin(state.heading) + c * Math.cos(state.heading)),
    heading: state.heading + dtheta,
  };
}

/** Distance euclidienne du rover au bord de l'aire (0 = au bord). */
export function distanceToArenaBoundary(state: RoverState, cfg: RoverConfig): number {
  const half = cfg.arenaSize / 2;
  return Math.min(half - Math.abs(state.x), half - Math.abs(state.y));
}

/**
 * Distance au capteur ultrasonique : plus courte distance du point de capteur
 * (à l'avant du rover) à un obstacle, ou au bord de l'aire. Calcul réel.
 */
export function ultrasonicDistance(state: RoverState, cfg: RoverConfig, obstacles: Obstacle[]): number {
  const sensorLen = 0.08;
  const sx = state.x + sensorLen * Math.cos(state.heading);
  const sy = state.y + sensorLen * Math.sin(state.heading);
  let best = distanceToArenaBoundary({ x: sx, y: sy, heading: state.heading }, cfg);
  for (const o of obstacles) {
    // Distance du point au rectangle (axes-aligned), en coordonnées mètres.
    const dx = Math.max(o.x - o.halfW - sx, sx - (o.x + o.halfW), 0);
    const dy = Math.max(o.y - o.halfH - sy, sy - (o.y + o.halfH), 0);
    best = Math.min(best, Math.hypot(dx, dy));
  }
  return Math.max(0, best);
}

/** Collision : le rover est dans un obstacle ou hors aire. */
export function isColliding(state: RoverState, cfg: RoverConfig, obstacles: Obstacle[]): boolean {
  if (Math.abs(state.x) > cfg.arenaSize / 2 || Math.abs(state.y) > cfg.arenaSize / 2) return true;
  for (const o of obstacles) {
    const dx = Math.abs(state.x - o.x);
    const dy = Math.abs(state.y - o.y);
    if (dx <= o.halfW && dy <= o.halfH) return true;
  }
  return false;
}

/** Projection du rover sur une surface SVG de taille donnée. */
export function projectRover(
  state: RoverState,
  cfg: RoverConfig,
  width: number,
  height: number,
  padding = 24,
) {
  const scale = (Math.min(width, height) - padding * 2) / cfg.arenaSize;
  const cx = width / 2;
  const cy = height / 2;
  return {
    x: cx + state.x * scale,
    y: cy - state.y * scale,
    scale,
    heading: state.heading,
  };
}

/** Obstacles projetés en SVG. */
export function projectObstacles(
  obstacles: Obstacle[],
  cfg: RoverConfig,
  width: number,
  height: number,
  padding = 24,
) {
  const scale = (Math.min(width, height) - padding * 2) / cfg.arenaSize;
  const cx = width / 2;
  const cy = height / 2;
  return obstacles.map((o) => ({
    x: cx + o.x * scale - o.halfW * scale,
    y: cy - o.y * scale - o.halfH * scale,
    w: o.halfW * 2 * scale,
    h: o.halfH * 2 * scale,
  }));
}
