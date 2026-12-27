import { type CSSProperties, type PointerEvent, useCallback, useRef, useState } from 'react';

interface Ripple {
  id: number;
  x: number;
  y: number;
  size: number;
}

export interface RippleHandlers {
  onPointerDown?: (event: PointerEvent<HTMLElement>) => void;
  ripples: Ripple[];
}

/**
 * Ondulation au clic : le diamètre couvre le point le plus éloigné du bouton,
 * donc l'onde ne s'arrête jamais avant le bord.
 */
export function useRipple(enabled = true): RippleHandlers {
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const sequence = useRef(0);

  const onPointerDown = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (!enabled) return;
      const element = event.currentTarget;
      const rect = element.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const size = Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y)) * 2;
      sequence.current += 1;
      const id = sequence.current;
      setRipples((current) => [...current.slice(-2), { id, x, y, size }]);
      window.setTimeout(() => {
        setRipples((current) => current.filter((ripple) => ripple.id !== id));
      }, 700);
    },
    [enabled],
  );

  return { onPointerDown, ripples };
}

/** Couche d'ondes, purement décorative : elle ne capte aucun clic. */
export function RippleLayer({ ripples }: { ripples: Ripple[] }) {
  if (ripples.length === 0) return null;
  return (
    <span className="k-ripple-layer" aria-hidden="true">
      {ripples.map((ripple) => (
        <span
          key={ripple.id}
          className="k-ripple-dot"
          style={
            {
              left: ripple.x - ripple.size / 2,
              top: ripple.y - ripple.size / 2,
              width: ripple.size,
              height: ripple.size,
            } satisfies CSSProperties
          }
        />
      ))}
    </span>
  );
}
