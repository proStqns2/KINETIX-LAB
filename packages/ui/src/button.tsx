'use client';

import { Slot } from 'radix-ui';
import { type ComponentProps, type PointerEvent, useCallback, useState } from 'react';
import { cn } from './cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'md' | 'sm' | 'icon';

const VARIANTS: Record<Variant, string> = {
  primary:
    'border border-accent-fill bg-accent-fill text-on-accent shadow-md hover:border-accent-fill-hover hover:bg-accent-fill-hover hover:shadow-lg disabled:border-line disabled:bg-elevated disabled:text-ink-faint disabled:shadow-none',
  secondary:
    'border border-line-strong bg-surface text-ink shadow-sm hover:border-accent hover:bg-elevated hover:shadow-md disabled:border-line disabled:bg-sunken disabled:text-ink-faint disabled:shadow-none',
  ghost:
    'border border-transparent bg-transparent text-ink-muted hover:border-line hover:bg-elevated hover:text-ink hover:shadow-sm disabled:border-transparent disabled:bg-transparent disabled:opacity-50 disabled:shadow-none',
  danger:
    'border border-danger bg-danger text-on-accent shadow-md hover:brightness-110 hover:shadow-lg disabled:border-line disabled:bg-elevated disabled:text-ink-faint disabled:shadow-none',
};

const SIZES: Record<Size, string> = {
  md: 'h-11 px-5 text-[0.9375rem]',
  sm: 'h-9 px-3.5 text-sm',
  icon: 'size-10 shrink-0',
};

/** Brillance de survol : blanche sur un fond plein, accentuée sur un fond neutre. */
const SHEEN: Record<Variant, string> = {
  primary: '',
  secondary: 'k-btn-secondary-glow',
  ghost: 'k-btn-ghost-glow',
  danger: '',
};

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: Variant;
  size?: Size;
  /** Applique le style à l'enfant (un lien, par exemple) au lieu de créer un bouton. */
  asChild?: boolean;
  /** Affiche un anneau de calcul et bloque les clics sans changer la largeur. */
  loading?: boolean;
  /** Désactive l'ondulation pour les très petites commandes. */
  ripple?: boolean;
}

interface Ripple {
  id: number;
  x: number;
  y: number;
  size: number;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  asChild,
  loading = false,
  ripple = true,
  className,
  children,
  disabled,
  onPointerDown,
  onPointerMove,
  ...props
}: ButtonProps) {
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const [pointer, setPointer] = useState<{ x: string; y: string } | null>(null);

  const handlePointerDown = useCallback(
    (event: PointerEvent<HTMLButtonElement>) => {
      onPointerDown?.(event);
      if (!ripple) return;
      const element = event.currentTarget;
      const rect = element.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const radius = Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y));
      setRipples((current) => [
        ...current.slice(-1),
        { id: Date.now(), x: x - radius, y: y - radius, size: radius * 2 },
      ]);
    },
    [onPointerDown, ripple],
  );

  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLButtonElement>) => {
      onPointerMove?.(event);
      const rect = event.currentTarget.getBoundingClientRect();
      setPointer({
        x: `${Math.round(((event.clientX - rect.left) / rect.width) * 100)}%`,
        y: `${Math.round(((event.clientY - rect.top) / rect.height) * 100)}%`,
      });
    },
    [onPointerMove],
  );

  const shared = {
    style: pointer ? ({ '--k-pointer-x': pointer.x, '--k-pointer-y': pointer.y } as never) : undefined,
    className: cn(
      'k-btn relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg font-semibold tracking-[-0.01em] hover:-translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:pointer-events-none disabled:opacity-45',
      '[&>svg]:shrink-0',
      SHEEN[variant],
      VARIANTS[variant],
      SIZES[size],
      className,
    ),
    onPointerDown: handlePointerDown,
    onPointerMove: handlePointerMove,
    onPointerLeave: () => setPointer(null),
  };

  // Slot n'accepte qu'un seul enfant : les couches décoratives ne sont montées
  // que sur le vrai bouton, jamais autour d'un lien.
  if (asChild) {
    return (
      <Slot.Root {...shared} {...props}>
        {children}
      </Slot.Root>
    );
  }

  return (
    <button
      type="button"
      data-loading={loading ? 'true' : 'false'}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      {...shared}
      {...props}
    >
      {children}
      {loading && <span className="k-btn-spinner" aria-hidden="true" />}
      {ripple && (
        <span className="k-ripple-layer" aria-hidden="true">
          {ripples.map((item) => (
            <span
              key={item.id}
              className="k-ripple-dot"
              style={{ left: item.x, top: item.y, width: item.size, height: item.size }}
              onAnimationEnd={() =>
                setRipples((current) => current.filter((rippleItem) => rippleItem.id !== item.id))
              }
            />
          ))}
        </span>
      )}
      <span className="k-sheen" aria-hidden="true" />
    </button>
  );
}
