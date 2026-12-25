import { type Workflow, webhookPath } from '@kinetix/agents-core';
import { Badge, Button } from '@kinetix/ui';
import { useState } from 'react';
import { copyText } from '@/lib/download';
import { formatMs } from '@/lib/format';
import { useHealthStore } from '@/store/health';
import { useLab } from '@/store/lab';

const BODY = { input: 'Bielle-manivelle avec une bielle de 140 mm' };

type Reply = { status: number | null; ms: number; text: string };

export function Webhook({ agent }: { agent: Workflow }) {
  const notify = useLab((s) => s.notify);
  const [reply, setReply] = useState<Reply | null>(null);
  const [busy, setBusy] = useState(false);
  const url = `${location.origin}${webhookPath(agent.id)}`;
  const command = `curl -X POST '${url}' \\\n  -H 'Content-Type: application/json' \\\n  -d '${JSON.stringify(BODY)}'`;

  const test = async () => {
    setBusy(true);
    const start = performance.now();
    const done = (status: number | null, text: string) =>
      setReply({ status, text, ms: performance.now() - start });
    try {
      const response = await fetch(webhookPath(agent.id), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(BODY),
        signal: AbortSignal.timeout(10_000),
      });
      const text = await response.text();
      done(
        response.status,
        response.headers.get('content-type')?.includes('json')
          ? JSON.stringify(JSON.parse(text), null, 2)
          : text,
      );
    } catch (error) {
      done(null, (error as Error).message);
    } finally {
      setBusy(false);
      void useHealthStore.getState().refresh();
    }
  };

  return (
    <div className="max-w-[52rem]">
      <p className="text-ink-muted">
        Le même workflow, exécuté par le serveur. Accès public, limité à 10 appels par minute et par adresse.
      </p>
      <pre className="modeling-scroll mt-4 overflow-auto rounded-md bg-sunken p-4 font-mono text-sm leading-relaxed">
        {command}
      </pre>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="primary" onClick={test} disabled={busy}>
          {busy ? 'Appel en cours…' : 'Envoyer cet appel'}
        </Button>
        <Button
          onClick={async () => {
            const ok = await copyText(command);
            notify(ok ? 'Commande copiée.' : 'Copie refusée par le navigateur.', ok ? 'ok' : 'danger');
          }}
        >
          Copier la commande
        </Button>
      </div>
      {reply && (
        <div className="mt-6">
          <p role="status" className="flex items-center gap-3 text-sm">
            <Badge tone={reply.status === 200 ? 'ok' : 'danger'}>
              {reply.status ? `HTTP ${reply.status}` : 'Aucune réponse'}
            </Badge>
            <span className="text-ink-muted">Aller-retour : {formatMs(reply.ms)}</span>
          </p>
          <pre className="mt-3 max-h-96 overflow-auto rounded-md bg-sunken p-4 font-mono text-xs leading-relaxed">
            {reply.text}
          </pre>
        </div>
      )}
    </div>
  );
}
