import type { WorkflowRun } from '@kinetix/agents-core';
import { Button } from '@kinetix/ui';
import { Link } from '@tanstack/react-router';
import { Play } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { formatMs } from '@/lib/format';

interface RunBarProps {
  busy: boolean;
  problems: string[];
  run: WorkflowRun | null;
  failure: string | null;
  onRun: (input: string) => void;
}

export function RunBar({ busy, problems, run, failure, onRun }: RunBarProps) {
  const [input, setInput] = useState('Bielle-manivelle, manivelle 45 mm et bielle 140 mm');
  const blocked = problems.length > 0;
  const error = failure ?? run?.steps.find((s) => s.status === 'error')?.summary;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onRun(input.trim());
  };
  return (
    <div className="modeling-scroll max-h-[45dvh] overflow-y-auto border-line border-t bg-surface">
      <form onSubmit={submit} className="flex flex-wrap items-center gap-2 p-3">
        <label htmlFor="workflow-input" className="sr-only">
          Énoncé envoyé au déclencheur
        </label>
        <input
          id="workflow-input"
          value={input}
          maxLength={1500}
          onChange={(e) => setInput(e.target.value)}
          className="h-11 min-w-0 flex-1 basis-60 rounded-md border border-line-strong bg-sunken px-3 text-base outline-none focus:border-accent"
        />
        <Button type="submit" variant="primary" disabled={busy || blocked}>
          <Play size={16} aria-hidden="true" />
          {busy ? 'En cours…' : 'Exécuter'}
        </Button>
      </form>
      <div role="status" className="px-4 text-sm empty:hidden">
        {blocked && <p className="pb-3 text-warn">{problems.join(' ')}</p>}
        {!blocked && error && <p className="pb-3 text-danger">{error}</p>}
        {!blocked && !error && run && (
          <div className="flex flex-wrap items-end justify-between gap-3 pb-3">
            <ul>
              {run.report.map((line) => (
                <li key={line} className="py-0.5">
                  {line}
                </li>
              ))}
              <li className="py-0.5 text-ink-muted">
                Calculé en {formatMs(run.ms)}, hors ralenti d'affichage.
              </li>
            </ul>
            {run.modelLink && (
              <Button asChild size="sm">
                <Link to="/spark" search={{ m: run.modelLink.id, ...run.modelLink.params }}>
                  Ouvrir dans SI-Spark
                </Link>
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
