import type { MechanismDef, Params } from '@kinetix/domain-kinematics';

export function slugify(value: string): string {
  const slug = value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'modele';
}

export function exportStem(def: MechanismDef, q: number): string {
  return `${slugify(def.name)}-${Math.round(q)}`;
}

/** Document autonome et relisible : configuration, pose et contacts, sans scène graphique. */
export function mechanismDocument(def: MechanismDef, params: Params, q: number): string {
  const driver = def.driver(params);
  const state = def.at(params, q);
  return `${JSON.stringify(
    {
      format: 'kinetix-mechanism',
      version: 1,
      mechanism: { id: def.id, name: def.name, space: def.space },
      params,
      pose: { angle: q, unit: driver.unit, outputs: state.outputs },
      bodies: state.bodies.map(({ id, name, ground }) => ({ id, name, ground })),
      joints: state.joints.map(({ id, type, bodies, point, axis }) => ({ id, type, bodies, point, axis })),
    },
    null,
    2,
  )}\n`;
}
