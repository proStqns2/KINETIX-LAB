import type { BeamSpec } from '@kinetix/science-core/schemas';

export const SECTION_LABELS: Record<BeamSpec['section'], string> = {
  rect: 'Section rectangulaire',
  circle: 'Section circulaire pleine',
  tube: 'Section tubulaire',
  'i-beam': 'Profilé en I',
};

export const SUPPORT_LABELS: Record<BeamSpec['support'], string> = {
  console: 'Console encastrée-libre',
  appuyee: 'Simplement appuyée',
};

export const LOAD_LABELS: Record<BeamSpec['load'], string> = {
  point: 'Charge concentrée',
  uniform: 'Charge répartie',
};

export function Result({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="rounded-md border border-line bg-sunken p-3">
      <dt className="text-ink-muted text-xs">{label}</dt>
      <dd className="mt-1 font-mono text-sm tnum">
        {value}
        {unit && <span className="ml-1 text-ink-muted">{unit}</span>}
      </dd>
    </div>
  );
}
