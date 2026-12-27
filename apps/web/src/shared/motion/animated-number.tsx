import { cn } from '@kinetix/ui';
import { useEffect, useRef, useState } from 'react';
import { formatAnimatedNumber, isSpringSettled, springStep } from './spring';

export interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  unit?: string;
  /** Durée maximale de la transition, en millisecondes. */
  duration?: number;
  className?: string;
  flash?: boolean;
}

const now = (): number => (typeof performance === 'undefined' ? Date.now() : performance.now());

/** Compteur animé par ressort amorti : la valeur finale reste exacte. */
export function AnimatedNumber({
  value,
  decimals = 0,
  unit,
  duration = 700,
  className,
  flash = true,
}: AnimatedNumberProps) {
  const [display, setDisplay] = useState(value);
  const [flashing, setFlashing] = useState(false);
  const frame = useRef<number | null>(null);
  const previous = useRef(value);

  useEffect(() => {
    const from = previous.current;
    previous.current = value;
    if (from === value) return;
    if (typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') {
      setDisplay(value);
      return;
    }
    const start = now();
    let state = { value: from, velocity: 0 };
    setFlashing(flash);
    const tick = () => {
      const elapsed = now() - start;
      const target = value;
      let next = springStep(state, target, 1 / 60, 220, 26);
      if (elapsed >= duration) next = { value: target, velocity: 0 };
      state = next;
      setDisplay(next.value);
      if (!isSpringSettled(next, target)) {
        frame.current = window.requestAnimationFrame(tick);
      } else {
        setDisplay(target);
        frame.current = null;
      }
    };
    frame.current = window.requestAnimationFrame(tick);
    return () => {
      if (frame.current !== null) window.cancelAnimationFrame(frame.current);
      frame.current = null;
    };
  }, [value, duration, flash]);

  useEffect(() => {
    if (!flashing) return;
    const timer = window.setTimeout(() => setFlashing(false), 900);
    return () => window.clearTimeout(timer);
  }, [flashing]);

  return (
    <span
      data-testid="animated-number"
      className={cn('tnum inline-block tabular-nums', flashing && 'k-flash', className)}
      aria-live="off"
    >
      {formatAnimatedNumber(display, { decimals, unit })}
    </span>
  );
}
