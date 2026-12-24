import type { Mobility } from '@kinetix/domain-kinematics';
import { cn } from '@kinetix/ui';

const minus = (a: number, b: number): string => `${a} − ${b}`;

function Figure({
  symbol,
  name,
  value,
  proof,
  warn,
}: {
  symbol: string;
  name: string;
  value: number;
  proof: string;
  warn?: boolean;
}) {
  return (
    <div className="flex-1 px-4 py-3">
      <dt className="text-ink-muted text-sm">
        <span className="font-semibold text-ink">{symbol}</span> {name}
      </dt>
      <dd>
        <span
          className={cn(
            'block font-bold font-wide text-4xl leading-tight tnum',
            warn ? 'text-warn' : 'text-ink',
          )}
        >
          {value}
        </span>
        <span className="font-mono text-ink-muted text-xs">{proof}</span>
      </dd>
    </div>
  );
}

/** m et h, chacun avec l'opération qui le produit. */
export function MobilityFigures({ result }: { result: Mobility }) {
  const { Ic, Ec, rc, m, h } = result;
  return (
    <dl className="flex divide-x divide-line">
      <Figure symbol="m" name="mobilité" value={m} proof={`Ic − rang = ${minus(Ic, rc)}`} />
      <Figure symbol="h" name="hyperstatisme" value={h} proof={`Ec − rang = ${minus(Ec, rc)}`} warn={h > 0} />
    </dl>
  );
}
