import {
  findIsostatic,
  findMechanism,
  genericState,
  type IsostaticResult,
  JOINTS,
  type MechanismDef,
  type Params,
} from '@kinetix/domain-kinematics';
import { plural } from '@kinetix/spark-core/format';
import { Button } from '@kinetix/ui';
import { useEffect, useRef, useState } from 'react';
import { formatMs } from '@/lib/format';
import type { IsostaticRequest, IsostaticResponse } from './isostatic.worker';

interface Search {
  key: string;
  result: IsostaticResult;
  ms: number;
}

/** Recherche lancée à la demande, hors du thread React pour les mécanismes de la bibliothèque. */
export function Isostatic({ def, params }: { def: MechanismDef; params: Params }) {
  const [search, setSearch] = useState<Search | null>(null);
  const [busy, setBusy] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const worker = useRef<Worker | null>(null);
  const request = useRef(0);
  const key = `${def.id}:${JSON.stringify(params)}`;

  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` annule volontairement toute recherche obsolète.
  useEffect(() => {
    request.current += 1;
    worker.current?.terminate();
    setBusy(false);
    setWarning(null);
    setError(null);
  }, [key]);

  useEffect(
    () => () => {
      request.current += 1;
      worker.current?.terminate();
    },
    [],
  );

  if (def.check(params)) return null;

  const local = (requestId: number, message?: string) => {
    try {
      const started = performance.now();
      const result = findIsostatic(genericState(def, params), 3);
      if (request.current !== requestId) return;
      setSearch({ key, result, ms: performance.now() - started });
      setWarning(message ?? null);
      setError(null);
    } catch (cause) {
      if (request.current === requestId) setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      if (request.current === requestId) setBusy(false);
    }
  };

  const run = () => {
    const requestId = ++request.current;
    const started = performance.now();
    worker.current?.terminate();
    worker.current = null;
    setBusy(true);
    setWarning(null);
    setError(null);
    setSearch(null);

    // Une définition AI ne peut pas être clonée : son calcul local reste la seule source fiable.
    if (findMechanism(def.id) !== def || typeof Worker === 'undefined') {
      local(requestId, 'Calcul local : le worker isostatique n’est pas disponible pour ce modèle.');
      return;
    }

    try {
      const instance = new Worker(new URL('./isostatic.worker.ts', import.meta.url), {
        type: 'module',
      });
      worker.current = instance;
      instance.addEventListener('message', (event: MessageEvent<IsostaticResponse>) => {
        if (request.current !== requestId) return;
        const response = event.data;
        instance.terminate();
        if ('error' in response) {
          local(requestId, response.error);
          return;
        }
        setSearch({ key, result: response.result, ms: performance.now() - started });
        setBusy(false);
      });
      instance.addEventListener('error', (event) => {
        event.preventDefault();
        if (request.current !== requestId) return;
        instance.terminate();
        local(requestId, event.message || 'Le worker isostatique a échoué.');
      });
      const input: IsostaticRequest = { id: def.id, params };
      instance.postMessage(input);
    } catch (cause) {
      local(requestId, cause instanceof Error ? cause.message : 'Impossible de créer le worker isostatique.');
    }
  };

  const current = search?.key === key ? search : null;

  return (
    <div className="px-4 py-3">
      <h2 className="font-semibold">Montage isostatique</h2>
      <p className="mt-1 text-ink-muted text-sm">
        Cherche les liaisons à libérer pour annuler h dans l’espace, sans changer m.
      </p>
      {busy && (
        <p role="status" className="mt-3 text-ink-muted text-sm">
          Recherche dans un worker…
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-danger text-sm">
          {error}
        </p>
      )}
      {warning && (
        <p role="status" className="mt-3 text-warn text-sm">
          {warning} Le résultat local est affiché.
        </p>
      )}
      {current ? (
        <Found result={current.result} ms={current.ms} />
      ) : (
        !busy && (
          <Button size="sm" className="mt-3" onClick={run}>
            Chercher
          </Button>
        )
      )}
    </div>
  );
}

function Found({ result, ms }: { result: IsostaticResult; ms: number }) {
  const { initial, proposals, tested, truncated } = result;
  if (initial.h === 0) return <p className="mt-3 text-ok text-sm">Déjà isostatique dans l’espace : h = 0.</p>;
  const scope = `${plural(tested, 'combinaison recalculée', 'combinaisons recalculées')}${ms > 0 ? ` en ${formatMs(ms)}` : ''}${truncated ? ', recherche interrompue avant la fin' : ''}.`;
  if (proposals.length === 0)
    return (
      <p className="mt-3 text-sm text-warn">
        Dans l’espace, h = {initial.h}. Aucun remplacement testé ne l’annule. {scope}
      </p>
    );
  return (
    <div className="mt-3 text-sm">
      <p>Dans l’espace, h = {initial.h}. Pour obtenir h = 0 :</p>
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
