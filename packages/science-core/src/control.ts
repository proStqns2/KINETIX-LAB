import type { Complex } from './complex';
import {
  type FrequencyPoint,
  frequencyResponse,
  logFrequencies,
  nyquistResponse,
  type StabilityMargins,
  stabilityMargins,
  type TransferFunction,
} from './frequency';
import { CONTROL_SYSTEM_IDS, type ControlConfig, ControlConfigSchema } from './schemas';

export type { StabilityMargins } from './frequency';
export type { ControlConfig } from './schemas';

export interface ControlPreset {
  id: ControlConfig['system'];
  name: string;
  description: string;
  config: ControlConfig;
}

const base = {
  gain: 1,
  omega0: 4,
  damping: 0.35,
  controller: 'none',
  kp: 1,
  ki: 0,
  kd: 0,
  input: 'step',
  duration: 5,
  dt: 0.01,
} as const;

export const CONTROL_PRESETS: readonly ControlPreset[] = [
  {
    id: 'first-order',
    name: 'Système du premier ordre',
    description: 'Réponse exponentielle et temps de montée.',
    config: { ...base, system: 'first-order', omega0: 2 },
  },
  {
    id: 'second-order',
    name: 'Système du second ordre',
    description: 'Gain K, pulsation naturelle ω₀ et amortissement ξ.',
    config: { ...base, system: 'second-order' },
  },
  {
    id: 'dc-motor',
    name: 'Moteur à courant continu',
    description: 'Modèle réduit du MCC avec correcteur PID.',
    config: {
      ...base,
      system: 'dc-motor',
      omega0: 8,
      damping: 0.5,
      controller: 'PID',
      kp: 2,
      ki: 1,
      kd: 0.05,
    },
  },
  {
    id: 'power-steering',
    name: 'Direction assistée',
    description: 'Asservissement de position d’un système de direction.',
    config: {
      ...base,
      system: 'power-steering',
      omega0: 6,
      damping: 0.45,
      controller: 'PI',
      kp: 1.5,
      ki: 0.4,
    },
  },
  {
    id: 'robot-arm',
    name: 'Bras manipulateur asservi',
    description: 'Réponse angulaire d’un axe de bras manipulateur.',
    config: { ...base, system: 'robot-arm', omega0: 5, damping: 0.3, controller: 'PD', kp: 2, kd: 0.2 },
  },
  {
    id: 'temperature',
    name: 'Régulation de température',
    description: 'Boucle de température avec action de rappel.',
    config: { ...base, system: 'temperature', omega0: 1.5, damping: 0.8, controller: 'PI', kp: 1, ki: 0.2 },
  },
];

export const DEFAULT_CONTROL_CONFIG: ControlConfig = CONTROL_PRESETS[1]?.config ?? {
  ...base,
  system: 'second-order',
};

export function plantFor(config: ControlConfig): TransferFunction {
  const { gain, omega0, damping, system } = config;
  if (system === 'first-order') {
    return { numerator: [gain * omega0], denominator: [1, omega0] };
  }
  if (!CONTROL_SYSTEM_IDS.includes(system)) throw new Error(`Système inconnu : ${String(system)}.`);
  return {
    numerator: [gain * omega0 * omega0],
    denominator: [1, 2 * damping * omega0, omega0 * omega0],
  };
}

export function controllerFor(config: ControlConfig): TransferFunction {
  switch (config.controller) {
    case 'none':
      return { numerator: [1], denominator: [1] };
    case 'P':
      return { numerator: [config.kp], denominator: [1] };
    case 'PI':
      return { numerator: [config.kp, config.ki], denominator: [1, 0] };
    case 'PD':
      return { numerator: [config.kd, config.kp], denominator: [1] };
    case 'PID':
      return { numerator: [config.kd, config.kp, config.ki], denominator: [1, 0] };
  }
}

function trimPolynomial(values: readonly number[]): number[] {
  const result = [...values];
  while (result.length > 1 && Math.abs(result[0] ?? 0) < 1e-12) result.shift();
  return result.length ? result : [0];
}

function leftPad(values: readonly number[], length: number): number[] {
  if (values.length > length) throw new Error('Fonction de transfert non propre.');
  return [...Array.from({ length: length - values.length }, () => 0), ...values];
}

function multiplyPolynomial(a: readonly number[], b: readonly number[]): number[] {
  const result = Array.from({ length: a.length + b.length - 1 }, () => 0);
  for (let i = 0; i < a.length; i += 1) {
    for (let j = 0; j < b.length; j += 1) result[i + j] = (result[i + j] ?? 0) + (a[i] ?? 0) * (b[j] ?? 0);
  }
  return trimPolynomial(result);
}

function addPolynomial(a: readonly number[], b: readonly number[]): number[] {
  const length = Math.max(a.length, b.length);
  const left = leftPad(a, length);
  const right = leftPad(b, length);
  return trimPolynomial(left.map((value, index) => value + (right[index] ?? 0)));
}

export function closedLoop(config: ControlConfig): {
  openLoop: TransferFunction;
  tracking: TransferFunction;
  disturbance: TransferFunction;
} {
  const plant = plantFor(config);
  const controller = controllerFor(config);
  const loopNumerator = multiplyPolynomial(controller.numerator, plant.numerator);
  const loopDenominator = multiplyPolynomial(controller.denominator, plant.denominator);
  const denominator = addPolynomial(loopDenominator, loopNumerator);
  if (denominator[0] === 0) throw new Error('La boucle fermée est singulière.');
  return {
    openLoop: { numerator: loopNumerator, denominator: loopDenominator },
    tracking: { numerator: loopNumerator, denominator },
    disturbance: {
      numerator: multiplyPolynomial(plant.numerator, controller.denominator),
      denominator,
    },
  };
}

interface StateSpace {
  a: number[][];
  b: number[];
  c: number[];
  d: number;
}

function stateSpace(transfer: TransferFunction): StateSpace {
  const denominator = trimPolynomial(transfer.denominator);
  const order = denominator.length - 1;
  if (order < 1 || (denominator[0] ?? 0) === 0) throw new Error('Ordre du système invalide.');
  const lead = denominator[0] ?? 1;
  const monic = denominator.map((value) => value / lead);
  const numerator = leftPad(transfer.numerator, denominator.length).map((value) => value / lead);
  const a = Array.from({ length: order }, () => Array.from({ length: order }, () => 0));
  for (let rowIndex = 0; rowIndex < order - 1; rowIndex += 1) {
    const row = a[rowIndex];
    if (row) row[rowIndex + 1] = 1;
  }
  a[order - 1] = monic
    .slice(1)
    .reverse()
    .map((value) => -value);
  const b = Array.from({ length: order }, (_, index) => (index === order - 1 ? 1 : 0));
  const c = numerator.slice(1).reverse();
  return { a, b, c, d: numerator[0] ?? 0 };
}

function dot(a: readonly number[], b: readonly number[]): number {
  return a.reduce((sum, value, index) => sum + value * (b[index] ?? 0), 0);
}

export interface TimeSample {
  t: number;
  y: number;
  input: number;
}

export interface ResponseMetrics {
  finalValue: number;
  riseTime5Pct: number | null;
  overshootPct: number | null;
  steadyStateError: number | null;
  finite: boolean;
}

function inputAt(kind: ControlConfig['input'], t: number): number {
  if (kind === 'ramp') return t;
  return 1;
}

function simulateParsed(
  config: ControlConfig,
  transfer: TransferFunction,
): { samples: TimeSample[]; metrics: ResponseMetrics } {
  const system = stateSpace(transfer);
  const steps = Math.max(1, Math.ceil(config.duration / config.dt));
  const dt = config.duration / steps;
  let state = Array.from({ length: system.a.length }, () => 0);
  const samples: TimeSample[] = [];
  const output = (t: number, value: readonly number[]): number =>
    dot(system.c, value) + system.d * inputAt(config.input, t);
  samples.push({ t: 0, y: output(0, state), input: inputAt(config.input, 0) });

  const derivative = (t: number, value: readonly number[]): number[] => {
    const input = inputAt(config.input, t);
    return system.a.map((row, index) => dot(row, value) + (system.b[index] ?? 0) * input);
  };
  for (let step = 0; step < steps; step += 1) {
    const t = step * dt;
    const k1 = derivative(t, state);
    const k2 = derivative(
      t + dt / 2,
      state.map((value, index) => value + (dt / 2) * (k1[index] ?? 0)),
    );
    const k3 = derivative(
      t + dt / 2,
      state.map((value, index) => value + (dt / 2) * (k2[index] ?? 0)),
    );
    const k4 = derivative(
      t + dt,
      state.map((value, index) => value + dt * (k3[index] ?? 0)),
    );
    state = state.map(
      (value, index) =>
        value +
        (dt / 6) * ((k1[index] ?? 0) + 2 * (k2[index] ?? 0) + 2 * (k3[index] ?? 0) + (k4[index] ?? 0)),
    );
    const nextTime = (step + 1) * dt;
    samples.push({ t: nextTime, y: output(nextTime, state), input: inputAt(config.input, nextTime) });
  }

  const finalValue = samples.at(-1)?.y ?? 0;
  const finite = samples.every((sample) => Number.isFinite(sample.y));
  const peak = samples.reduce((maximum, sample) => Math.max(maximum, Math.abs(sample.y)), 0);
  const target = Math.abs(finalValue) * 0.05;
  const rise = target > 0 ? (samples.find((sample) => Math.abs(sample.y) >= target)?.t ?? null) : null;
  const overshoot =
    finalValue === 0 ? null : Math.max(0, ((peak - Math.abs(finalValue)) / Math.abs(finalValue)) * 100);
  const reference = config.input === 'ramp' ? config.duration : config.input === 'step' ? 1 : null;
  return {
    samples,
    metrics: {
      finalValue,
      riseTime5Pct: rise,
      overshootPct: overshoot,
      steadyStateError: reference === null ? null : finalValue - reference,
      finite,
    },
  };
}

export interface ControlAnalysis {
  config: ControlConfig;
  transfer: TransferFunction;
  samples: TimeSample[];
  metrics: ResponseMetrics;
  bode: FrequencyPoint[];
  openLoop: TransferFunction;
  openLoopBode: FrequencyPoint[];
  margins: StabilityMargins;
  /** Nyquist de la boucle ouverte, utilisée pour l’étude de stabilité. */
  nyquist: Complex[];
}

export function analyseControl(input: ControlConfig): ControlAnalysis {
  const config = ControlConfigSchema.parse(input);
  const loops = closedLoop(config);
  const transfer = config.input === 'disturbance' ? loops.disturbance : loops.tracking;
  const simulation = simulateParsed(config, transfer);
  const frequencies = logFrequencies(config.omega0 / 1000, config.omega0 * 1000, 240);
  const bode = frequencyResponse(loops.tracking, frequencies);
  const openLoopBode = frequencyResponse(loops.openLoop, frequencies);
  const trackingMargins = stabilityMargins(bode);
  const openLoopMargins = stabilityMargins(openLoopBode);
  return {
    config,
    transfer: loops.tracking,
    openLoop: loops.openLoop,
    samples: simulation.samples,
    metrics: simulation.metrics,
    bode,
    openLoopBode,
    margins: { ...openLoopMargins, cutoffOmega: trackingMargins.cutoffOmega },
    nyquist: nyquistResponse(loops.openLoop, frequencies),
  };
}
