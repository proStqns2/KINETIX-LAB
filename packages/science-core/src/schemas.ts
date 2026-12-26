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

export const MeasurementSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  unit: z.string(),
  theory: z.number().finite(),
  measurement: z.number().finite().nonnegative(),
});
export type Measurement = z.infer<typeof MeasurementSchema>;
