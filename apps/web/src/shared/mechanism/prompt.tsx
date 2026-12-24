import { Button } from '@kinetix/ui';
import { ArrowRight } from 'lucide-react';
import { type FormEvent, useId, useState } from 'react';
import { useLab } from '@/store/lab';

export const EXAMPLES = [
  'Bielle-manivelle, manivelle 45 mm et bielle 140 mm',
  'Joint de cardan entre deux arbres concourants',
  'Réducteur planétaire à 3 satellites',
  "Benne d'un camion levée par vérin",
] as const;

export const PLACEHOLDER = 'Une manivelle de 40 mm entraîne une bielle de 120 mm';

interface PromptProps {
  label: string;
  allowAi?: boolean;
  examples?: number;
}

/** Saisie d'un énoncé. Champ vide : l'exemple affiché est calculé. Entrée lance le calcul, Maj + Entrée va à la ligne. */
export function PromptForm({ label, allowAi = true, examples = EXAMPLES.length }: PromptProps) {
  const id = useId();
  const submit = useLab((s) => s.submit);
  const pending = useLab((s) => s.outcome?.kind === 'ai-pending');
  const [text, setText] = useState('');

  const run = (value: string) => {
    setText(value);
    void submit(value, { allowAi });
  };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    run(text.trim() || PLACEHOLDER);
  };

  return (
    <form onSubmit={onSubmit} className="@container">
      <label htmlFor={id} className="mb-2 block font-medium text-sm">
        {label}
      </label>
      <div className="flex @md:flex-row flex-col items-end gap-2 rounded-lg border border-line-strong bg-sunken p-2 focus-within:border-accent">
        <textarea
          id={id}
          rows={2}
          value={text}
          maxLength={1500}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) onSubmit(e);
          }}
          placeholder={PLACEHOLDER}
          className="min-h-12 w-full flex-1 resize-none bg-transparent px-2 py-1 text-base text-ink outline-none placeholder:text-ink-faint"
        />
        <Button type="submit" variant="primary" disabled={pending}>
          Tracer
          <ArrowRight size={16} aria-hidden="true" />
        </Button>
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1" aria-label="Exemples d'énoncés">
        {EXAMPLES.slice(0, examples).map((e) => (
          <li key={e}>
            <button
              type="button"
              onClick={() => run(e)}
              className="py-1 text-left text-ink-muted text-sm underline decoration-line-strong underline-offset-4 hover:text-ink hover:decoration-accent"
            >
              {e}
            </button>
          </li>
        ))}
      </ul>
    </form>
  );
}
