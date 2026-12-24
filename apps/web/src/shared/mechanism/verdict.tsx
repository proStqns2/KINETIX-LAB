import { LIBRARY } from '@kinetix/domain-kinematics';
import { LoaderCircle } from 'lucide-react';
import { useLab } from '@/store/lab';

/** Ce que le moteur a compris, ou pourquoi il n'a pas répondu. */
export function Verdict() {
  const outcome = useLab((s) => s.outcome);
  const open = useLab((s) => s.open);
  if (!outcome) return null;

  if (outcome.kind === 'local' && outcome.ok) {
    const understood = outcome.stages[0]?.detail;
    return (
      <p role="status" className="text-ink-muted text-sm">
        {understood}
      </p>
    );
  }
  if (outcome.kind === 'ai-pending') {
    return (
      <p role="status" className="flex items-center gap-2 text-ink-muted text-sm">
        <LoaderCircle size={16} aria-hidden="true" className="animate-spin" />
        {outcome.mode === 'image'
          ? 'Analyse de l’image : le fournisseur serveur est consulté, 5 s au maximum.'
          : "Énoncé hors bibliothèque : l'IA serveur est consultée, 5 s au maximum."}
      </p>
    );
  }
  if (outcome.kind === 'ai' && outcome.response.ok) {
    return (
      <p role="status" className="text-ink-muted text-sm">
        Modèle proposé par {outcome.response.model}, puis vérifié et recalculé ici. Relisez-le avant de vous
        en servir.
      </p>
    );
  }

  const detail =
    outcome.kind === 'ai' && !outcome.response.ok
      ? outcome.mode === 'image'
        ? `Analyse d’image : ${outcome.response.message}`
        : `${outcome.reason} IA serveur : ${outcome.response.message}`
      : outcome.reason;
  const outside = outcome.kind === 'ai' || outcome.stages[0]?.status === 'failed';
  return (
    <div role="alert" className="text-sm">
      <p className="text-warn">{detail}</p>
      {outside && (
        <>
          <p className="mt-2 text-ink-muted">
            Le schéma affiché reste le précédent. Mécanismes disponibles :
          </p>
          <ul className="mt-1 flex flex-wrap gap-x-4">
            {LIBRARY.map((d) => (
              <li key={d.id}>
                <button
                  type="button"
                  onClick={() => open(d.id)}
                  className="py-1 text-accent-ink underline decoration-line-strong underline-offset-4 hover:decoration-accent"
                >
                  {d.name}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
