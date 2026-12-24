import type { ModelingAiSuggestion } from '@kinetix/modeling-core';
import { Badge, Button } from '@kinetix/ui';
import { useState } from 'react';
import { describeHealth, useHealth } from '@/store/health';

interface AiPanelProps {
  busy: boolean;
  suggestion: ModelingAiSuggestion | null;
  error: string | null;
  onSuggest: (prompt: string) => void;
  onApply: () => void;
}

export function AiPanel({ busy, suggestion, error, onSuggest, onApply }: AiPanelProps) {
  const health = useHealth();
  const [prompt, setPrompt] = useState('');
  const [label, tone] = describeHealth(health);
  const unavailable =
    health.kind !== 'ready' ||
    health.health.state === 'not_configured' ||
    health.health.state === 'circuit_open';
  return (
    <section className="p-4" aria-labelledby="ai-title">
      <div className="flex items-center justify-between gap-2">
        <h2 id="ai-title" className="font-semibold">
          Assistance IA
        </h2>
        <Badge tone={unavailable ? 'neutral' : tone}>{unavailable ? 'bientôt' : label}</Badge>
      </div>
      <p className="mt-2 text-ink-muted text-sm">
        Facultative et serveur uniquement. La suggestion ne contient ni coordonnées, ni SVG, ni validation.
      </p>
      <label className="mt-3 block text-ink-muted text-xs" htmlFor="ai-prompt">
        Instruction pour la suggestion
      </label>
      <textarea
        id="ai-prompt"
        rows={3}
        maxLength={1500}
        className="mt-1 w-full rounded-md border border-line-strong bg-sunken p-2 text-sm"
        value={prompt}
        onChange={(event) => setPrompt(event.target.value)}
        placeholder="Ex. propose une exigence et un bloc pour la manivelle"
      />
      <Button
        size="sm"
        className="mt-2 w-full"
        disabled={unavailable || busy || !prompt.trim()}
        title={unavailable ? label : undefined}
        onClick={() => onSuggest(prompt.trim())}
      >
        {unavailable
          ? 'Assistance IA indisponible'
          : busy
            ? 'Suggestion en cours…'
            : 'Demander une suggestion IA'}
      </Button>
      {unavailable && <p className="mt-2 text-ink-muted text-xs">{label}. Aucun appel n’est envoyé.</p>}
      {error && (
        <div role="alert" className="mt-3 rounded-md border border-warn p-3 text-sm">
          <p className="text-warn">{error}</p>
          <p className="mt-1 text-ink-muted">
            Repli local : le projet est inchangé ; utilisez les diagnostics locaux.
          </p>
        </div>
      )}
      {suggestion && (
        <div className="mt-3 rounded-md border border-line p-3">
          <p className="text-ok text-sm">Suggestion reçue : relecture humaine obligatoire.</p>
          <p className="mt-1 text-ink-muted text-xs">
            {suggestion.nodes.length} nœud(s), {suggestion.edges.length} arête(s). Aucun résultat n’est validé
            par l’IA.
          </p>
          <pre className="mt-2 max-h-56 overflow-auto rounded-md bg-sunken p-2 font-mono text-xs">
            {JSON.stringify(suggestion, null, 2)}
          </pre>
          <Button size="sm" className="mt-2" onClick={onApply}>
            Appliquer après relecture
          </Button>
        </div>
      )}
    </section>
  );
}
