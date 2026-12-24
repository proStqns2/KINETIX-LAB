import type { MechanismDef, Params } from '@kinetix/domain-kinematics';
import { Slider } from '@kinetix/ui';
import { formatValue } from '@/lib/format';
import { useLab } from '@/store/lab';

export function Dimensions({ def, params }: { def: MechanismDef; params: Params }) {
  const setParam = useLab((s) => s.setParam);
  if (def.params.length === 0) return null;
  return (
    <div>
      <h2 className="mb-2 font-semibold">Dimensions</h2>
      <ul>
        {def.params.map((p) => {
          const value = params[p.id] ?? p.default;
          return (
            <li key={p.id} className="py-1">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="text-ink-muted">{p.label}</span>
                <span className="font-mono tnum">
                  {p.symbol} = {formatValue(value, p.unit)}
                </span>
              </div>
              <Slider
                label={p.label}
                valueText={formatValue(value, p.unit)}
                value={value}
                min={p.min}
                max={p.max}
                step={p.step}
                onChange={(v) => setParam(p.id, v)}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
