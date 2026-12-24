import type { AiHealth, VersionInfo } from '@kinetix/spark-core';
import { Badge, Button } from '@kinetix/ui';
import { useEffect, useState } from 'react';
import { fetchVersion } from '@/lib/api';
import { formatMs, formatTime } from '@/lib/format';
import { describeHealth, useHealth } from '@/store/health';

const OUTCOMES: Record<string, string> = {
  success: 'Réussi',
  timeout: 'Délai dépassé',
  http_error: 'Refusé par le fournisseur',
  network_error: 'Fournisseur injoignable',
  invalid_output: 'Réponse invalide',
};

export default function StatusPage() {
  const [refresh, setRefresh] = useState(0);
  const health = useHealth(refresh);
  const [label, tone] = describeHealth(health);
  return (
    <div className="mx-auto w-full max-w-[64rem] px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-bold font-wide text-3xl">État du service</h1>
        <Button size="sm" onClick={() => setRefresh((n) => n + 1)}>
          Relire l'état
        </Button>
      </div>
      <Version refresh={refresh} />
      <section aria-labelledby="ia" className="mt-12">
        <div className="flex items-center gap-3">
          <h2 id="ia" className="font-semibold text-xl">
            IA serveur
          </h2>
          <Badge tone={tone}>{label}</Badge>
        </div>
        {health.kind === 'error' && <p className="mt-3 text-danger">{health.message}</p>}
        {health.kind === 'ready' && <Ai health={health.health} />}
      </section>
    </div>
  );
}

function Version({ refresh }: { refresh: number }) {
  const [state, setState] = useState<VersionInfo | Error | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `refresh` déclenche la relecture
  useEffect(() => {
    let live = true;
    fetchVersion().then(
      (v) => live && setState(v),
      (e: Error) => live && setState(e),
    );
    return () => {
      live = false;
    };
  }, [refresh]);

  const site = __BUILD_INFO__;
  const api = state && !(state instanceof Error) ? state : null;
  const rows = [
    ['Site', `build ${site.shortSha}`],
    ['API', state instanceof Error ? state.message : api ? `build ${api.shortSha}` : 'lecture…'],
    ['Branche', site.branch ?? 'inconnue'],
    ['Compilé le', formatTime(site.builtAt)],
    ['Environnement', api?.environment ?? '…'],
  ] as const;
  return (
    <section aria-labelledby="version" className="mt-8">
      <h2 id="version" className="font-semibold text-xl">
        Version
      </h2>
      <dl className="mt-3 divide-y divide-line border-line border-y">
        {rows.map(([name, value]) => (
          <div key={name} className="grid grid-cols-[9rem_1fr] gap-4 py-2.5">
            <dt className="text-ink-muted">{name}</dt>
            <dd className="break-all font-mono text-sm leading-6">{value}</dd>
          </div>
        ))}
      </dl>
      {api && api.sha !== site.sha && (
        <p className="mt-3 text-warn">Le site et l'API ne viennent pas du même commit : rechargez la page.</p>
      )}
    </section>
  );
}

function Ai({ health }: { health: AiHealth }) {
  if (health.providers.length === 0)
    return (
      <p className="mt-3 max-w-[44rem] text-ink-muted">
        Aucune clé n'est configurée côté serveur. SI-Spark et les agents fonctionnent avec le moteur local ;
        seuls les énoncés hors bibliothèque ont besoin de l'IA.
      </p>
    );
  return (
    <>
      <ul className="mt-3 divide-y divide-line border-line border-y">
        {health.providers.map((p) => (
          <li key={p.id} className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-2.5">
            <span className="font-mono text-sm">{p.model}</span>
            <span className="text-ink-muted text-sm">
              {p.lastSuccessAt
                ? `Dernier succès : ${formatTime(p.lastSuccessAt)}`
                : 'Aucun succès sur cette instance'}
            </span>
          </li>
        ))}
      </ul>
      <h3 className="mt-6 font-semibold">Derniers appels de cette instance</h3>
      {health.telemetry.length === 0 ? (
        <p className="mt-2 text-ink-muted">Aucun appel depuis son démarrage.</p>
      ) : (
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <thead className="text-ink-muted">
              <tr>
                <th className="py-2 font-medium">Heure</th>
                <th className="py-2 font-medium">Résultat</th>
                <th className="py-2 font-medium">Code HTTP</th>
                <th className="py-2 text-right font-medium">Durée</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line border-line border-t">
              {health.telemetry.map((t) => (
                <tr key={t.at + t.latencyMs}>
                  <td className="py-2">{formatTime(t.at)}</td>
                  <td className="py-2">{OUTCOMES[t.outcome] ?? t.outcome}</td>
                  <td className="py-2 font-mono">{t.status ?? 'aucun'}</td>
                  <td className="py-2 text-right font-mono tnum">{formatMs(t.latencyMs)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
