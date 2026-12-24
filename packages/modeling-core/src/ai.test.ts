import { describe, expect, it } from 'vitest';
import { ModelingAiResponse, ModelingAiSuggestion } from './ai';
import { mergeAiSuggestion } from './ai-merge';
import { emptyProject } from './exercises';

describe('contrat IA du laboratoire', () => {
  it('accepte uniquement la sémantique sans position ni diagnostic', () => {
    const suggestion = ModelingAiSuggestion.parse({
      nodes: [{ id: 'req-ai', kind: 'requirement', name: 'Exigence', text: 'Texte' }],
      edges: [],
    });
    expect(suggestion.nodes[0]).not.toHaveProperty('position');
    expect(() =>
      ModelingAiSuggestion.parse({
        nodes: [{ id: 'x', kind: 'block', name: 'X', position: { x: 1, y: 2 } }],
        edges: [],
      }),
    ).toThrow();
  });

  it('fusionne localement et refuse les collisions sans modification partielle', () => {
    const project = emptyProject();
    const suggestion = ModelingAiSuggestion.parse({
      nodes: [{ id: 'req-ai', kind: 'requirement', name: 'Exigence IA' }],
      edges: [],
    });
    const merged = mergeAiSuggestion(project, suggestion);
    expect(merged.nodes).toHaveLength(1);
    expect(merged.nodes[0]?.position).toEqual({ x: 60, y: 60 });
    expect(() => mergeAiSuggestion(merged, suggestion)).toThrow('existe déjà');
    expect(merged.nodes).toHaveLength(1);
  });

  it('valide strictement la réponse et limite les corrections à trois', () => {
    const response = ModelingAiResponse.parse({
      ok: false,
      reason: 'invalid_output',
      message: 'Réponse invalide',
      attempts: 3,
      latencyMs: 12,
    });
    expect(response.attempts).toBe(3);
    expect(() =>
      ModelingAiResponse.parse({ ok: true, reason: 'success', message: 'x', attempts: 4, latencyMs: 1 }),
    ).toThrow();
  });
});
