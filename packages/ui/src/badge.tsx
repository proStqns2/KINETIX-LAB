import type { ReactNode } from 'react';
import { cn } from './cn';

export type Tone = 'neutral' | 'ok' | 'warn' | 'danger' | 'accent';

const TONES: Record<Tone, string> = {
  neutral: 'border-line-strong text-ink-muted',
  ok: 'border-ok text-ok',
  warn: 'border-warn text-warn',
  danger: 'border-danger text-danger',
  accent: 'border-accent text-accent-ink',
};

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center whitespace-nowrap rounded-sm border px-1.5 font-medium text-xs',
        TONES[tone],
      )}
    >
      {children}
    </span>
  );
}

const LAMPS: Record<Tone, string> = {
  neutral: 'bg-ink-faint',
  ok: 'bg-ok',
  warn: 'bg-warn',
  danger: 'bg-danger',
  accent: 'bg-accent',
};
export const Lamp = ({ tone }: { tone: Tone }) => (
  <span aria-hidden="true" className={cn('inline-block size-2 shrink-0 rounded-full', LAMPS[tone])} />
);
