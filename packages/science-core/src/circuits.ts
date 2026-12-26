import { absComplex, addComplex, type Complex, divComplex, makeComplex, mulComplex } from './complex';
import {
  type FrequencyPoint,
  frequencyResponse,
  logFrequencies,
  type StabilityMargins,
  stabilityMargins,
  type TransferFunction,
} from './frequency';
import { type CircuitSpec, CircuitSpecSchema } from './schemas';

export type { CircuitSpec } from './schemas';

export interface PowerBalance {
  active: number;
  reactive: number;
  apparent: number;
  powerFactor: number | null;
  phaseDeg: number;
}

export interface EquivalentCircuit {
  voltage: number;
  impedance: Complex;
  resistance: number | null;
  current: Complex;
  steps: string[];
}

export interface CircuitAnalysis {
  spec: CircuitSpec;
  impedance: Complex;
  transfer: TransferFunction;
  resonanceOmega: number | null;
  qualityFactor: number | null;
  /** Bande passante du passe-bande, ou coupure du filtre passe-bas/du premier ordre. */
  bandwidth: number | null;
  equivalent: EquivalentCircuit;
  power: PowerBalance;
  bode: FrequencyPoint[];
  margins: StabilityMargins;
}

export const CIRCUIT_PRESETS: readonly { id: CircuitSpec['kind']; name: string; spec: CircuitSpec }[] = [
  {
    id: 'divider',
    name: 'Pont diviseur · Thévenin/Norton',
    spec: { kind: 'divider', voltage: 12, resistance: 1000, resistance2: 2000, frequency: 50 },
  },
  {
    id: 'rc-low',
    name: 'Filtre RC passe-bas',
    spec: { kind: 'rc-low', voltage: 5, resistance: 1000, capacitance: 0.000001, frequency: 159.155 },
  },
  {
    id: 'rc-high',
    name: 'Filtre RC passe-haut',
    spec: { kind: 'rc-high', voltage: 5, resistance: 1000, capacitance: 0.000001, frequency: 159.155 },
  },
  {
    id: 'rl-low',
    name: 'Filtre RL passe-bas',
    spec: { kind: 'rl-low', voltage: 12, resistance: 10, inductance: 0.1, frequency: 15.915 },
  },
  {
    id: 'rl-high',
    name: 'Filtre RL passe-haut',
    spec: { kind: 'rl-high', voltage: 12, resistance: 10, inductance: 0.1, frequency: 15.915 },
  },
  {
    id: 'rlc-low',
    name: 'Filtre RLC série passe-bas',
    spec: {
      kind: 'rlc-low',
      voltage: 10,
      resistance: 20,
      inductance: 0.1,
      capacitance: 0.00001,
      frequency: 159.155,
    },
  },
  {
    id: 'rlc-band',
    name: 'Filtre RLC série passe-bande',
    spec: {
      kind: 'rlc-band',
      voltage: 10,
      resistance: 20,
      inductance: 0.1,
      capacitance: 0.00001,
      frequency: 159.155,
    },
  },
  {
    id: 'rlc-parallel',
    name: 'RLC parallèle · résonance',
    spec: {
      kind: 'rlc-parallel',
      voltage: 10,
      resistance: 100,
      inductance: 0.1,
      capacitance: 0.00001,
      frequency: 159.155,
    },
  },
];

const FIRST_CIRCUIT = CIRCUIT_PRESETS[0];
if (!FIRST_CIRCUIT) throw new Error('Le catalogue de circuits est vide.');
export const DEFAULT_CIRCUIT: CircuitSpec = CIRCUIT_PRESETS[5]?.spec ?? FIRST_CIRCUIT.spec;

function positive(value: number | undefined, label: string): number {
  if (value === undefined || !(value > 0)) throw new Error(`${label} doit être strictement positif.`);
  return value;
}

function reactance(spec: CircuitSpec, omega: number): number {
  const inductive = spec.inductance === undefined ? 0 : omega * spec.inductance;
  const capacitive =
    spec.capacitance === undefined || spec.capacitance === 0 ? 0 : 1 / (omega * spec.capacitance);
  return inductive - capacitive;
}

function impedanceFor(spec: CircuitSpec, omega: number): Complex {
  const resistance = spec.resistance;
  if (spec.kind === 'divider') return makeComplex(resistance + (spec.resistance2 ?? resistance));
  if (spec.kind === 'rlc-parallel') {
    const inductance = positive(spec.inductance, 'L');
    const capacitance = positive(spec.capacitance, 'C');
    const admittance = addComplex(
      addComplex(makeComplex(1 / resistance), divComplex(makeComplex(1), makeComplex(0, omega * inductance))),
      makeComplex(0, omega * capacitance),
    );
    return divComplex(makeComplex(1), admittance);
  }
  return makeComplex(resistance, reactance(spec, omega));
}

function transferFor(spec: CircuitSpec): TransferFunction {
  const r = spec.resistance;
  const r2 = spec.resistance2 ?? r;
  switch (spec.kind) {
    case 'divider':
      return { numerator: [r2], denominator: [r, r2] };
    case 'rc-low': {
      const c = positive(spec.capacitance, 'C');
      return { numerator: [1], denominator: [r * c, 1] };
    }
    case 'rc-high': {
      const c = positive(spec.capacitance, 'C');
      return { numerator: [r * c, 0], denominator: [r * c, 1] };
    }
    case 'rl-low': {
      const l = positive(spec.inductance, 'L');
      return { numerator: [r], denominator: [l, r] };
    }
    case 'rl-high': {
      const l = positive(spec.inductance, 'L');
      return { numerator: [l, 0], denominator: [l, r] };
    }
    case 'rlc-low':
    case 'rlc-band': {
      const l = positive(spec.inductance, 'L');
      const c = positive(spec.capacitance, 'C');
      const denominator = [l * c, r * c, 1];
      return spec.kind === 'rlc-low'
        ? { numerator: [1], denominator }
        : { numerator: [r * c, 0], denominator };
    }
    case 'rlc-parallel': {
      const l = positive(spec.inductance, 'L');
      const c = positive(spec.capacitance, 'C');
      return { numerator: [l, 0], denominator: [r * l * c, l, r] };
    }
  }
}

function equivalentFor(spec: CircuitSpec, impedance: Complex): EquivalentCircuit {
  const voltage = spec.voltage;
  if (spec.kind === 'divider') {
    const r1 = spec.resistance;
    const r2 = positive(spec.resistance2, 'R2');
    const rth = (r1 * r2) / (r1 + r2);
    const eth = (voltage * r2) / (r1 + r2);
    const current = divComplex(makeComplex(eth), makeComplex(rth));
    return {
      voltage: eth,
      impedance: makeComplex(rth),
      resistance: rth,
      current,
      steps: [
        `E_th = V × R2 / (R1 + R2) = ${eth.toFixed(6)} V`,
        `R_th = R1 ∥ R2 = ${(r1 * r2).toFixed(6)} / ${(r1 + r2).toFixed(6)} = ${rth.toFixed(6)} Ω`,
        `I_N = E_th / R_th = ${current.re.toFixed(6)} A`,
      ],
    };
  }
  const current = divComplex(makeComplex(voltage), impedance);
  const resistance = Math.abs(impedance.im) < 1e-9 ? impedance.re : null;
  return {
    voltage,
    impedance,
    resistance,
    current,
    steps: [
      `Dipôle série : E_th = ${voltage.toFixed(6)} V (source ideale).`,
      `Z_th = ${impedance.re.toFixed(6)} ${impedance.im >= 0 ? '+' : '−'} j${Math.abs(impedance.im).toFixed(6)} Ω`,
      `I_N = E_th / Z_th = ${current.re.toFixed(6)} ${current.im >= 0 ? '+' : '−'} j${Math.abs(current.im).toFixed(6)} A`,
    ],
  };
}

function powerFor(spec: CircuitSpec, impedance: Complex): PowerBalance {
  const magnitudeSquared = impedance.re * impedance.re + impedance.im * impedance.im;
  if (magnitudeSquared === 0) throw new Error('Impédance nulle : bilan de puissance indéfini.');
  const voltageSquared = spec.voltage * spec.voltage;
  const active = (voltageSquared * impedance.re) / magnitudeSquared;
  const reactive = (voltageSquared * impedance.im) / magnitudeSquared;
  const apparent = voltageSquared / absComplex(impedance);
  const powerFactor = apparent === 0 ? null : active / apparent;
  return {
    active,
    reactive,
    apparent,
    powerFactor,
    phaseDeg: (Math.atan2(reactive, active) * 180) / Math.PI,
  };
}

function lowPassCutoff(spec: CircuitSpec): number {
  const inductance = positive(spec.inductance, 'L');
  const capacitance = positive(spec.capacitance, 'C');
  const a = (inductance * capacitance) ** 2;
  const b = spec.resistance ** 2 * capacitance ** 2 - 2 * inductance * capacitance;
  const discriminant = b * b + 4 * a;
  const squaredOmega = (-b + Math.sqrt(discriminant)) / (2 * a);
  if (!(squaredOmega > 0) || !Number.isFinite(squaredOmega)) {
    throw new Error('La coupure du filtre RLC passe-bas est indéfinie.');
  }
  return Math.sqrt(squaredOmega);
}

export function analyseCircuit(input: CircuitSpec): CircuitAnalysis {
  const spec = CircuitSpecSchema.parse(input);
  const omega = 2 * Math.PI * spec.frequency;
  const impedance = impedanceFor(spec, omega);
  const transfer = transferFor(spec);
  const hasReactive =
    spec.kind !== 'divider' &&
    spec.kind !== 'rc-low' &&
    spec.kind !== 'rc-high' &&
    spec.kind !== 'rl-low' &&
    spec.kind !== 'rl-high';
  const inductance = spec.inductance;
  const capacitance = spec.capacitance;
  const resonanceOmega =
    hasReactive && inductance !== undefined && capacitance !== undefined && inductance > 0 && capacitance > 0
      ? 1 / Math.sqrt(inductance * capacitance)
      : null;
  const qualityFactor =
    resonanceOmega === null
      ? null
      : spec.kind === 'rlc-parallel'
        ? spec.resistance * Math.sqrt((capacitance ?? 0) / (inductance ?? 1))
        : (1 / spec.resistance) * Math.sqrt((inductance ?? 1) / (capacitance ?? 1));
  const bandwidth =
    spec.kind === 'rlc-low'
      ? lowPassCutoff(spec)
      : resonanceOmega !== null && qualityFactor !== null && qualityFactor > 0
        ? resonanceOmega / qualityFactor
        : spec.kind === 'rc-low' || spec.kind === 'rc-high'
          ? 1 / (spec.resistance * positive(spec.capacitance, 'C'))
          : spec.kind === 'rl-low' || spec.kind === 'rl-high'
            ? spec.resistance / positive(spec.inductance, 'L')
            : null;
  const center =
    resonanceOmega ??
    (spec.kind === 'rc-low' || spec.kind === 'rc-high'
      ? 1 / (spec.resistance * positive(spec.capacitance, 'C'))
      : spec.kind === 'rl-low' || spec.kind === 'rl-high'
        ? spec.resistance / positive(spec.inductance, 'L')
        : 2 * Math.PI * spec.frequency);
  const frequencies = logFrequencies(center / 1000, center * 1000, 240);
  const bode = frequencyResponse(transfer, frequencies);
  return {
    spec,
    impedance,
    transfer,
    resonanceOmega,
    qualityFactor,
    bandwidth,
    equivalent: equivalentFor(spec, impedance),
    power: powerFor(spec, impedance),
    bode,
    margins: stabilityMargins(bode),
  };
}

export function circuitImpedanceAt(spec: CircuitSpec, frequency: number): Complex {
  return impedanceFor(spec, 2 * Math.PI * frequency);
}

export function complexPower(
  voltage: Complex,
  current: Complex,
): { active: number; reactive: number; apparent: number } {
  const power = mulComplex(voltage, { re: current.re, im: -current.im });
  return { active: power.re, reactive: power.im, apparent: absComplex(power) };
}
