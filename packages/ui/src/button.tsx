import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from './cn';

type Variant = 'primary' | 'secondary' | 'ghost';
type Size = 'md' | 'sm' | 'icon';

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-accent-fill text-on-accent hover:bg-accent-fill-hover disabled:hover:bg-elevated disabled:bg-elevated',
  secondary: 'border border-line-strong bg-surface text-ink hover:bg-elevated disabled:border-line',
  ghost:
    'bg-transparent text-ink-muted hover:bg-elevated hover:text-ink disabled:bg-transparent disabled:opacity-50',
};
const SIZES: Record<Size, string> = {
  md: 'h-11 px-4 text-[0.9375rem]',
  sm: 'h-9 px-3 text-sm',
  icon: 'size-10 shrink-0',
};

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: Variant;
  size?: Size;
  /** Applique le style à l'enfant (un lien, par exemple) au lieu de créer un bouton. */
  asChild?: boolean;
}

export function Button({ variant = 'secondary', size = 'md', asChild, className, ...props }: ButtonProps) {
  const Tag = asChild ? Slot.Root : 'button';
  return (
    <Tag
      {...(asChild ? {} : { type: 'button' as const })}
      className={cn(
        'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-colors',
        'disabled:cursor-not-allowed disabled:text-ink-faint',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    />
  );
}
