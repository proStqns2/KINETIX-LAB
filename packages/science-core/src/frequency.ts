import {
  absComplex,
  addComplex,
  argComplex,
  type Complex,
  divComplex,
  makeComplex,
  mulComplex,
} from './complex';

export interface TransferFunction {
  numerator: readonly number[];
  denominator: readonly number[];
}

export interface FrequencyPoint {
  omega: number;
  real: number;
  imag: number;
  magnitude: number;
  phase: number;
  gainDb: number;
}

export interface StabilityMargins {
  /** Pulsation à −3 dB, utile pour la bande passante d’un filtre. */
  cutoffOmega: number | null;
  /** Croisement à 0 dB utilisé pour la marge de phase. */
  gainCrossingOmega: number | null;
  phaseMarginDeg: number | null;
  gainMarginDb: number | null;
}

/** Évalue un polynôme dont les coefficients sont ordonnés du degré le plus élevé au constant. */
export function evaluatePolynomial(coefficients: readonly number[], value: Complex): Complex {
  return coefficients.reduce(
    (result, coefficient) => addComplex(mulComplex(result, value), makeComplex(coefficient)),
    makeComplex(0),
  );
}

export function transferAt(transfer: TransferFunction, omega: number): Complex {
  const s = makeComplex(0, omega);
  const denominator = evaluatePolynomial(transfer.denominator, s);
  return divComplex(evaluatePolynomial(transfer.numerator, s), denominator);
}

export function logFrequencies(min = 0.01, max = 1000, count = 240): number[] {
  if (!(min > 0 && max > min && count >= 2)) throw new Error('Plage fréquentielle invalide.');
  const ratio = Math.log(max / min) / (count - 1);
  return Array.from({ length: count }, (_, index) => min * Math.exp(index * ratio));
}

/** Réponse fréquentielle avec dépliage de phase pour les diagrammes de Bode. */
export function frequencyResponse(
  transfer: TransferFunction,
  frequencies: readonly number[] = logFrequencies(),
): FrequencyPoint[] {
  let previousPhase: number | null = null;
  return frequencies.map((omega) => {
    const value = transferAt(transfer, omega);
    const magnitude = absComplex(value);
    let phase = argComplex(value);
    if (previousPhase !== null) {
      while (phase - previousPhase > Math.PI) phase -= 2 * Math.PI;
      while (phase - previousPhase < -Math.PI) phase += 2 * Math.PI;
    }
    previousPhase = phase;
    return {
      omega,
      real: value.re,
      imag: value.im,
      magnitude,
      phase: (phase * 180) / Math.PI,
      gainDb: magnitude === 0 ? Number.NEGATIVE_INFINITY : 20 * Math.log10(magnitude),
    };
  });
}

interface Crossing {
  omega: number;
  gainDb: number;
  phase: number;
}

function gainCrossing(points: readonly FrequencyPoint[], threshold: number): Crossing | null {
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    if (!previous || !current || previous.gainDb === current.gainDb) continue;
    if ((previous.gainDb - threshold) * (current.gainDb - threshold) > 0) continue;
    const ratio = (threshold - previous.gainDb) / (current.gainDb - previous.gainDb);
    return {
      omega: previous.omega * Math.exp(Math.log(current.omega / previous.omega) * ratio),
      gainDb: threshold,
      phase: previous.phase + (current.phase - previous.phase) * ratio,
    };
  }
  return null;
}

function phaseCrossing(points: readonly FrequencyPoint[], target: number): Crossing | null {
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    if (!previous || !current || previous.phase === current.phase) continue;
    if ((previous.phase - target) * (current.phase - target) > 0) continue;
    const ratio = (target - previous.phase) / (current.phase - previous.phase);
    return {
      omega: previous.omega * Math.exp(Math.log(current.omega / previous.omega) * ratio),
      gainDb: previous.gainDb + (current.gainDb - previous.gainDb) * ratio,
      phase: target,
    };
  }
  return null;
}

/** Coupure à −3 dB, croisement à 0 dB et marges interpolées sur la réponse calculée. */
export function stabilityMargins(points: readonly FrequencyPoint[]): StabilityMargins {
  const finite = points.filter((point) => Number.isFinite(point.gainDb) && Number.isFinite(point.phase));
  const cutoff = gainCrossing(finite, -20 * Math.log10(Math.SQRT2));
  const gain = gainCrossing(finite, 0);
  const negativePhase = phaseCrossing(finite, -180);
  const positivePhase = phaseCrossing(finite, 180);
  const phase = negativePhase ?? positivePhase;
  return {
    cutoffOmega: cutoff?.omega ?? null,
    gainCrossingOmega: gain?.omega ?? null,
    phaseMarginDeg: gain ? 180 + gain.phase : null,
    gainMarginDb: phase ? -phase.gainDb : null,
  };
}

export function nyquistResponse(transfer: TransferFunction, frequencies: readonly number[]): Complex[] {
  return frequencies.flatMap((omega) => [transferAt(transfer, omega), transferAt(transfer, -omega)]);
}

/** Utilitaire partagé pour les tracés SVG ; les valeurs non finies sont exclues explicitement. */
export function finitePoints(points: readonly FrequencyPoint[]): FrequencyPoint[] {
  return points.filter((point) => Number.isFinite(point.gainDb) && Number.isFinite(point.phase));
}
