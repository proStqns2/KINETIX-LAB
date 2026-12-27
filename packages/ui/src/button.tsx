import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from './cn';

type Variant = 'primary' | 'secondary' | 'ghost';
type Size = 'md' | 'sm' | 'icon';

const VARIANTS: Record<Variant, string> = {
  primary:
    'border border-accent-fill bg-accent-fill text-on-accent shadow-md hover:-translate-y-0.5 hover:border-accent-fill-hover hover:bg-accent-fill-hover hover:shadow-lg active:translate-y-0 disabled:border-line disabled:bg-elevated disabled:text-ink-faint disabled:shadow-none',
  secondary:
    'border border-line-strong bg-surface text-ink shadow-sm hover:-translate-y-0.5 hover:border-accent hover:bg-elevated hover:shadow-md active:translate-y-0 disabled:border-line disabled:bg-sunken disabled:text-ink-faint disabled:shadow-none',
  ghost:
    'border border-transparent bg-transparent text-ink-muted hover:-translate-y-0.5 hover:border-line hover:bg-elevated hover:text-ink hover:shadow-sm active:translate-y-0 disabled:border-transparent disabled:bg-transparent disabled:opacity-50 disabled:shadow-none',
};
const SIZES: Record<Size, string> = {
  md: 'h-11 px-5 text-[0.9375rem]',
  sm: 'h-9 px-3.5 text-sm',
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
        'relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg font-semibold tracking-[-0.01em] transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas active:translate-y-px disabled:pointer-events-none disabled:opacity-45',
        '[&>svg]:shrink-0',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    />
  );
}
