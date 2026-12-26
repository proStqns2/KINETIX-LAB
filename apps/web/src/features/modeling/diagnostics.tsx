import type { ValidationResult } from '@kinetix/modeling-core';
import { Badge } from '@kinetix/ui';
import { Check, Circle, CircleAlert } from 'lucide-react';

export function DiagnosticsPanel({ result }: { result: ValidationResult }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto font-semibold text-lg">Diagnostic déterministe</h2>
        <Badge
          tone={
            result.emptyModel ? 'neutral' : result.valid ? 'ok' : result.errors.length ? 'danger' : 'warn'
          }
        >
          {result.emptyModel ? 'N/A' : result.valid ? 'Valide' : 'À corriger'}
        </Badge>
      </div>
      {result.emptyModel && result.score.label !== 'N/A — modèle vide' && (
        <p className="rounded-md border border-line p-3 text-sm text-ink-muted">N/A — modèle vide</p>
      )}
      <p className="rounded-md bg-sunken p-3 font-mono text-sm" aria-live="polite">
        {result.score.label}
      </p>
      {result.objectives.length > 0 && (
        <ul className="space-y-2">
          {result.objectives.map((objective) => (
            <li key={objective.id} className="flex items-start gap-2 text-sm">
              {objective.passed ? (
                <Check size={16} className="mt-0.5 shrink-0 text-ok" aria-label="Objectif validé" />
              ) : (
                <Circle
                  size={16}
                  className="mt-0.5 shrink-0 text-ink-faint"
                  aria-label="Objectif non validé"
                />
              )}
              <span>
                {objective.label}
                <span className="ml-1 text-ink-muted text-xs">({objective.observed} occurrence(s))</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {result.errors.length === 0 && result.warnings.length === 0 && (
        <p className="flex items-center gap-2 text-ok text-sm">
          <Check size={16} />
          Aucune erreur ou alerte.
        </p>
      )}
      {result.diagnostics.length > 0 && (
        <ul className="space-y-2">
          {result.diagnostics.map((item) => (
            <li key={JSON.stringify(item)} className="rounded-md border border-line p-3 text-sm">
              <div className="flex items-center gap-2">
                {item.severity === 'error' ? (
                  <CircleAlert size={16} className="text-danger" aria-hidden="true" />
                ) : (
                  <CircleAlert size={16} className="text-warn" aria-hidden="true" />
                )}
                <strong>{item.title}</strong>
                <Badge tone={item.severity === 'error' ? 'danger' : 'warn'}>{item.severity}</Badge>
              </div>
              <p className="mt-1 text-ink-muted">{item.detail}</p>
              <p className="mt-1 font-mono text-xs">{item.ruleId}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
