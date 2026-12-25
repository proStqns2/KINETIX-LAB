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
  const outputCount = def.at(safe, driver.min).outputs.length;
  const samples: Sample[] = [];
  for (let index = 0; index < count; index += 1) {
    const angle = driver.min + ((driver.max - driver.min) * index) / (count - 1);
    const state = def.at(safe, angle);
    samples.push({ angle, values: state.outputs.map((output) => output.value).slice(0, outputCount) });
  }
  return samples;
}

/** CSV UTF-8 avec en-tête et 181 positions, prêt à être ouvert dans un tableur. */
export function csvFor(def: MechanismDef, params: Params): string {
  const safe = sanitizeParams(def, params);
  const driver = def.driver(safe);
  const outputs = def.at(safe, driver.min).outputs;
  const rows = [
    [driver.label, ...outputs.map((output) => `${output.label} (${output.unit})`)].join(','),
    ...samplesFor(def, safe).map((sample) =>
      [sample.angle, ...sample.values].map((value) => value.toFixed(6)).join(','),
    ),
  ];
  return `\uFEFF${rows.join('\n')}\n`;
}
