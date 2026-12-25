import type { MechanismDef } from '@kinetix/domain-kinematics';
import { LIBRARY } from '@kinetix/domain-kinematics';

export type { Sample } from '../../shared/mechanism/course';
export { csvFor, initialParams, samplesFor } from '../../shared/mechanism/course';
export { LIBRARY };

export function getMechanism(id?: string): MechanismDef {
  const def = (id ? LIBRARY.find((item) => item.id === id) : undefined) ?? LIBRARY[0];
  if (!def) throw new Error('La bibliothèque de mécanismes est vide.');
  return def;
}

export const DEFAULT_MECHANISM = getMechanism();
