import {
  findIsostatic,
  genericState,
  type IsostaticResult,
  JOINTS,
  type MechanismDef,
  type Params,
} from '@kinetix/domain-kinematics';
import { plural } from '@kinetix/spark-core/format';
import { Button } from '@kinetix/ui';
import { useState } from 'react';
import { formatMs } from '@/lib/format';

interface Search {
  key: string;
  result: IsostaticResult;
  ms: number;
}

/** Recherche lancée à la demande : elle recalcule des dizaines de mécanismes. */
export function Isostatic({ def, params }: { def: MechanismDef; params: Params }) {
  const [search, setSearch] = useState<Search | null>(null);
  const key = `${def.id}${JSON.stringify(params)}`;
  if (def.check(params)) return null;
  const run = () => {
    const start = performance.now();
    const result = findIsostatic(genericState(def, params), 3);
    setSearch({ key, result, ms: performance.now() - start });
  };
  const current = search?.key === key ? search : null;

  return (
    <div className="px-4 py-3">
      <h2 className="font-semibold">Montage isostatique</h2>
      <p className="mt-1 text-ink-muted text-sm">
        Cherche les liaisons à libérer pour annuler h dans l'espace, sans changer m.
      </p>
      {current ? (
        <Found {...current} />
      ) : (
        <Button size="sm" className="mt-3" onClick={run}>
          Chercher
        </Button>
      )}
    </div>
  );
}

function Found({ result, ms }: Search) {
  const { initial, proposals, tested, truncated } = result;
  if (initial.h === 0) return <p className="mt-3 text-ok text-sm">Déjà isostatique dans l'espace : h = 0.</p>;
  const scope = `${plural(tested, 'combinaison recalculée', 'combinaisons recalculées')} en ${formatMs(ms)}${truncated ? ', recherche interrompue avant la fin' : ''}.`;
  if (proposals.length === 0)
    return (
      <p className="mt-3 text-sm text-warn">
        Dans l'espace, h = {initial.h}. Aucun remplacement testé ne l'annule. {scope}
      </p>
    );
  return (
    <div className="mt-3 text-sm">
      <p>Dans l'espace, h = {initial.h}. Pour obtenir h = 0 :</p>
      <ul className="mt-1.5">
        {proposals.map((p) => (
          <li
            key={p.changes.map((c) => c.id + c.to).join()}
            className="border-line border-t py-2 first:border-t-0"
          >
            {p.changes.map((c) => (
              <span key={c.id} className="block">
                <strong>{c.id}</strong> {JOINTS[c.from].label.toLowerCase()} →{' '}
                {JOINTS[c.to].label.toLowerCase()}
              </span>
            ))}
          </li>
        ))}
      </ul>
      <p className="text-ink-muted">{scope}</p>
    </div>
  );
}
