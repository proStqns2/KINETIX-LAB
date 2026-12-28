import { z } from 'zod';

export const CONTROL_SYSTEM_IDS = [
  'first-order',
  'second-order',
  'dc-motor',
  'power-steering',
  'robot-arm',
  'temperature',
] as const;
export const CONTROLLER_IDS = ['none', 'P', 'PI', 'PD', 'PID'] as const;
export const CONTROL_INPUT_IDS = ['step', 'ramp', 'disturbance'] as const;

export const ControlConfigSchema = z.object({
  system: z.enum(CONTROL_SYSTEM_IDS),
  gain: z.number().finite().positive(),
  omega0: z.number().finite().positive(),
  damping: z.number().finite().nonnegative(),
  controller: z.enum(CONTROLLER_IDS),
  kp: z.number().finite(),
  ki: z.number().finite(),
  kd: z.number().finite(),
  input: z.enum(CONTROL_INPUT_IDS),
  duration: z.number().finite().positive().max(30),
  dt: z.number().finite().positive().min(0.001).max(1),
});
export type ControlConfig = z.infer<typeof ControlConfigSchema>;

export const CIRCUIT_KINDS = [
  'divider',
  'rc-low',
  'rc-high',
  'rl-low',
  'rl-high',
  'rlc-low',
  'rlc-band',
  'rlc-parallel',
] as const;

export const CircuitSpecSchema = z.object({
  kind: z.enum(CIRCUIT_KINDS),
  voltage: z.number().finite().nonnegative(),
  resistance: z.number().finite().positive(),
  resistance2: z.number().finite().positive().optional(),
  inductance: z.number().finite().nonnegative().optional(),
  capacitance: z.number().finite().nonnegative().optional(),
  frequency: z.number().finite().positive(),
});
export type CircuitSpec = z.infer<typeof CircuitSpecSchema>;

export const BEAM_SECTION_IDS = ['rect', 'circle', 'tube', 'i-beam'] as const;
export const BEAM_SUPPORT_IDS = ['console', 'appuyee'] as const;
export const BEAM_LOAD_IDS = ['point', 'uniform'] as const;

export const BeamSpecSchema = z.object({
  section: z.enum(BEAM_SECTION_IDS),
  support: z.enum(BEAM_SUPPORT_IDS),
  load: z.enum(BEAM_LOAD_IDS),
  /** Longueur de la poutre, en mètres. */
  length: z.number().finite().positive().max(100),
  /** Module d'Young, en pascals. */
  young: z.number().finite().positive(),
  /** Limite élastique conventionnelle, en pascals. */
  elasticLimit: z.number().finite().positive(),
  /** Charge concentrée F (N) ou charge répartie q (N/m) selon `load`. */
  loadValue: z.number().finite().nonnegative().max(1e9),
  /** Largeur b (m) pour une section rectangulaire. */
  width: z.number().finite().positive().max(10).optional(),
  /** Hauteur h (m) pour une section rectangulaire ou un profilé en I. */
  height: z.number().finite().positive().max(10).optional(),
  /** Diamètre d (m) pour une section circulaire pleine. */
  diameter: z.number().finite().positive().max(10).optional(),
  /** Diamètre extérieur D (m) pour un tube. */
  outerDiameter: z.number().finite().positive().max(10).optional(),
  /** Diamètre intérieur d (m) pour un tube. */
  innerDiameter: z.number().finite().nonnegative().max(10).optional(),
  /** Largeur de semelle B (m) pour un profilé en I. */
  flangeWidth: z.number().finite().positive().max(10).optional(),
  /** Épaisseur de semelle tf (m) pour un profilé en I. */
  flangeThickness: z.number().finite().positive().max(10).optional(),
  /** Épaisseur d'âme tw (m) pour un profilé en I. */
  webThickness: z.number().finite().positive().max(10).optional(),
});
export type BeamSpec = z.infer<typeof BeamSpecSchema>;

export const THERMAL_MATERIAL_IDS = [
  'glass-wool',
  'polystyrene',
  'cork',
  'wood',
  'brick',
  'concrete',
  'glass',
  'steel',
  'custom',
] as const;

export const ThermalLayerSchema = z.object({
  material: z.enum(THERMAL_MATERIAL_IDS),
  /** Conductivité thermique λ, en W/(m·K). */
  conductivity: z.number().finite().positive(),
  /** Épaisseur e, en mètres. */
  thickness: z.number().finite().positive().max(5),
  label: z.string().trim().min(1).max(60),
});
export type ThermalLayer = z.infer<typeof ThermalLayerSchema>;

export const ThermalSpecSchema = z.object({
  /** Surface de la paroi, en mètres carrés. */
  surface: z.number().finite().positive().max(10000),
  /** Température intérieure, en degrés Celsius. */
  insideTemp: z.number().finite().min(-100).max(300),
  /** Température extérieure, en degrés Celsius. */
  outsideTemp: z.number().finite().min(-100).max(300),
  /** Coefficient d'échange intérieur h_i, en W/(m²·K). */
  insideExchange: z.number().finite().positive().max(1000),
  /** Coefficient d'échange extérieur h_e, en W/(m²·K). */
  outsideExchange: z.number().finite().positive().max(1000),
  /** Couches de l'intérieur vers l'extérieur, de 1 à 4. */
  layers: z.array(ThermalLayerSchema).min(1).max(4),
});
export type ThermalSpec = z.infer<typeof ThermalSpecSchema>;

export const MeasurementSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  unit: z.string(),
  theory: z.number().finite(),
  measurement: z.number().finite().nonnegative(),
});
export type Measurement = z.infer<typeof MeasurementSchema>;
