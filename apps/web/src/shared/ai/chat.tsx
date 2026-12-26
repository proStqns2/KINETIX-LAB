import {
  executeWorkflow,
  type SessionMemory,
  usesServer,
  type Workflow,
  type WorkflowRun,
} from '@kinetix/agents-core';
import { Button } from '@kinetix/ui';
import { Link } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { askSpark } from '@/lib/api';
import { formatMs } from '@/lib/format';
import { useHealthStore } from '@/store/health';

const SUGGESTIONS: Record<string, string[]> = {
  mobilite: ['Bielle-manivelle avec une bielle de 140 mm', 'Passe la bielle à 200 mm'],
  isostatisme: ['Joint de cardan', 'Vérin et chape'],
  interprete: ["Mécanisme d'essuie-glace avec un balancier de 90 mm", 'Un grille-pain connecté'],
  auditeur: ['Vérifie les mécanismes de référence'],
  'generateur-ia': ['Pantographe', 'Une grue à flèche relevable avec câble'],
};

interface Turn {
  id: number;
  input: string;
  run: WorkflowRun | null;
}

export function Chat({ agent }: { agent: Workflow }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState('');
  const memory = useRef<SessionMemory>({});
  const end = useRef<HTMLDivElement>(null);
  const busy = turns.at(-1)?.run === null;
  const suggestions = SUGGESTIONS[agent.id] ?? [];

  useEffect(() => {
    if (turns.length > 0) end.current?.scrollIntoView({ block: 'nearest' });
  }, [turns]);

  const send = async (input: string) => {
    if (busy || !input) return;
    setText('');
    const id = turns.length;
    setTurns((t) => [...t, { id, input, run: null }]);
    try {
      const run = await executeWorkflow(agent, input, { memory: memory.current, askServer: askSpark });
      setTurns((t) => t.map((turn) => (turn.id === id ? { ...turn, run } : turn)));
    } finally {
      void useHealthStore.getState().refresh();
    }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void send(text.trim());
  };

  return (
    <div className="mx-auto flex w-full max-w-[52rem] flex-1 flex-col p-4 sm:p-6">
      <ol className={turns.length > 0 ? 'flex-1 space-y-8' : ''} aria-live="polite">
        {turns.map((t) => (
          <li key={t.id}>
            <p className="ml-auto w-fit max-w-[85%] rounded-lg bg-elevated px-4 py-2.5">{t.input}</p>
            {t.run ? <Answer run={t.run} /> : <p className="mt-4 text-ink-muted">Calcul en cours…</p>}
          </li>
        ))}
      </ol>
      <div ref={end} />
      {turns.length === 0 && (
        <p className="text-ink-muted">
          {usesServer(agent)
            ? "Cet agent calcule dans votre navigateur, et n'appelle l'IA serveur que pour un énoncé hors bibliothèque."
            : 'Cet agent calcule dans votre navigateur, sans IA générative ni réseau.'}
        </p>
      )}
      <ul className="mt-6 flex flex-wrap gap-2">
        {suggestions.map((s) => (
          <li key={s}>
            <Button
              size="sm"
              disabled={busy}
              onClick={() => void send(s)}
              className="h-auto min-h-9 whitespace-normal py-1.5 text-left"
            >
              {s}
            </Button>
          </li>
        ))}
      </ul>
      <form onSubmit={submit} className="mt-3 flex gap-2">
        <label htmlFor="chat" className="sr-only">
          Message à l'agent {agent.name}
        </label>
        <input
          id="chat"
          value={text}
          maxLength={1500}
          autoComplete="off"
          placeholder="Votre énoncé"
          onChange={(e) => setText(e.target.value)}
          className="h-11 min-w-0 flex-1 rounded-md border border-line-strong bg-sunken px-3 text-base outline-none placeholder:text-ink-faint focus:border-accent"
        />
        <Button type="submit" variant="primary" disabled={busy || !text.trim()}>
          Envoyer
        </Button>
      </form>
    </div>
  );
}

function Answer({ run }: { run: WorkflowRun }) {
  const error = run.steps.find((s) => s.status === 'error');
  return (
    <div className="mt-4">
      {error ? (
        <p className="text-warn">{error.summary}</p>
      ) : (
        run.report.map((line) => (
          <p key={line} className="py-0.5">
            {line}
          </p>
        ))
      )}
      <div className="mt-2 flex flex-wrap items-start gap-x-6 gap-y-2 text-sm">
        <details className="text-ink-muted">
          <summary className="cursor-pointer py-1 hover:text-ink">
            {run.steps.filter((s) => s.status !== 'skipped').length} étapes en {formatMs(run.ms)}
          </summary>
          <ul className="mt-1 border-line border-l pl-3">
            {run.steps.map((s) => (
              <li key={s.nodeId} className="py-1">
                <span className="font-medium text-ink">{s.label}</span>{' '}
                <span className="font-mono text-xs">
                  {s.status === 'skipped' ? 'non exécuté' : formatMs(s.ms)}
                </span>
                {s.status !== 'skipped' && <span className="block">{s.summary}</span>}
              </li>
            ))}
          </ul>
        </details>
        {run.modelLink && (
          <Link
            to="/spark"
            search={{ m: run.modelLink.id, ...run.modelLink.params }}
            className="inline-flex items-center gap-1.5 py-1 text-accent-ink hover:underline"
          >
            Voir le schéma dans SI-Spark
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
}
