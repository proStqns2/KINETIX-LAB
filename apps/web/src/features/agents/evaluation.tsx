import {
  casesFor,
  type EvalCase,
  type EvalResult,
  evaluateWorkflow,
  type Workflow,
} from '@kinetix/agents-core';
import { Badge, Button } from '@kinetix/ui';
import { useState } from 'react';
import { formatMs } from '@/lib/format';

const expectedText = (c: EvalCase): string =>
  c.expected ? `${c.expected.mechanism}, m = ${c.expected.m}, h = ${c.expected.h}` : 'refus';

export function Evaluation({ agent }: { agent: Workflow }) {
  const [results, setResults] = useState<EvalResult[] | null>(null);
  const cases = casesFor(agent);
  const passed = results?.filter((r) => r.ok).length ?? 0;
  const run = async () => setResults(await evaluateWorkflow(agent));

  return (
    <div className="max-w-[64rem]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-[40rem] text-ink-muted">
          {cases.length} énoncés rédigés sans reprendre les noms de la bibliothèque. Le résultat attendu est
          fixé à l'avance. C'est un contrôle de non-régression : il ne dit rien des énoncés qui n'y figurent
          pas.
        </p>
        <Button variant={results ? 'secondary' : 'primary'} onClick={run}>
          {results ? 'Relancer' : `Lancer les ${cases.length} cas`}
        </Button>
      </div>
      {results && (
        <>
          <p role="status" className="mt-6 font-bold font-wide text-3xl">
            {passed} sur {results.length}
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[46rem] text-left text-sm">
              <thead className="text-ink-muted">
                <tr>
                  <th className="py-2 pr-4 font-medium">Énoncé</th>
                  <th className="py-2 pr-4 font-medium">Attendu</th>
                  <th className="py-2 pr-4 font-medium">Obtenu</th>
                  <th className="py-2 pr-4 font-medium">Verdict</th>
                  <th className="py-2 text-right font-medium">Durée</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line border-line border-t">
                {results.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 pr-4">{r.prompt}</td>
                    <td className="py-2.5 pr-4 text-ink-muted">{expectedText(r)}</td>
                    <td className="py-2.5 pr-4">{r.obtained}</td>
                    <td className="py-2.5 pr-4">
                      <Badge tone={r.ok ? 'ok' : 'danger'}>{r.ok ? 'Conforme' : 'Écart'}</Badge>
                    </td>
                    <td className="py-2.5 text-right font-mono tnum whitespace-nowrap tabular-nums">
                      {formatMs(r.ms)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
