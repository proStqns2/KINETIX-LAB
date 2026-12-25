import type { MechanismDef, Params } from '@kinetix/domain-kinematics';
import { defaultParams, sanitizeParams } from '@kinetix/domain-kinematics';

export interface Sample {
  angle: number;
  values: number[];
}

export const initialParams = (def: MechanismDef): Params => defaultParams(def);

/** Échantillonne une course complète, y compris ses deux extrémités. */
export function samplesFor(def: MechanismDef, params: Params): Sample[] {
  const safe = sanitizeParams(def, params);
  const driver = def.driver(safe);
  const count = 181;
  const samples: Sample[] = [];
  let outputCount = 0;
  let outputSchema = '';
  for (let index = 0; index < count; index += 1) {
    const angle = driver.min + ((driver.max - driver.min) * index) / (count - 1);
    const state = def.at(safe, angle);
    const values = state.outputs.map((output) => output.value);
    const schema = state.outputs.map((output) => `${output.label} (${output.unit})`).join('|');
    if (index === 0) {
      outputCount = values.length;
      outputSchema = schema;
    } else if (values.length !== outputCount || schema !== outputSchema) {
      throw new Error(`Les grandeurs de sortie de ${def.name} changent pendant la course.`);
    }
    samples.push({ angle, values });
  }
  return samples;
}

/** CSV UTF-8 avec en-tête et 181 positions, prêt à être ouvert dans un tableur. */
export function csvFor(def: MechanismDef, params: Params, precomputed?: Sample[]): string {
  const safe = sanitizeParams(def, params);
  const driver = def.driver(safe);
  const outputs = def.at(safe, driver.min).outputs;
  const reusable =
    precomputed?.length === 181 &&
    precomputed.every(
      (sample) =>
        Number.isFinite(sample.angle) &&
        sample.values.length === outputs.length &&
        sample.values.every(Number.isFinite),
    )
      ? precomputed
      : samplesFor(def, safe);
  const rows = [
    [driver.label, ...outputs.map((output) => `${output.label} (${output.unit})`)].join(','),
    ...reusable.map((sample) => [sample.angle, ...sample.values].map((value) => value.toFixed(6)).join(',')),
  ];
  return `\uFEFF${rows.join('\n')}\n`;
}
