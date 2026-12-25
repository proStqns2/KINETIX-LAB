import type { Driver } from '@kinetix/domain-kinematics';
import { type RefObject, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '@/shared/use-reduced-motion';

export interface Playback {
  q: number;
  playing: boolean;
  setPlaying: (playing: boolean) => void;
  seek: (q: number) => void;
}

/**
 * Fait avancer le paramètre d'entrée. Se met en pause hors écran, et ne démarre pas seul si
 * l'utilisateur préfère réduire les animations.
 */
export function usePlayback(driver: Driver, area: RefObject<HTMLElement | null>): Playback {
  const { min, max, periodic, speed } = driver;
  const canPlay = max > min;
  const reducedMotion = useReducedMotion();
  const [q, setQ] = useState(min + (max - min) * 0.14);
  const [playing, setPlaying] = useState(() => !reducedMotion);
  const [visible, setVisible] = useState(true);
  const direction = useRef(1);

  useEffect(() => {
    if (reducedMotion) setPlaying(false);
  }, [reducedMotion]);

  useEffect(() => {
    const element = area.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry?.isIntersecting ?? true), {
      rootMargin: '100px',
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [area]);

  useEffect(() => {
    setQ((current) => Math.min(max, Math.max(min, current)));
    if (periodic) direction.current = 1;
  }, [min, max, periodic]);

  useEffect(() => {
    if (!playing || !canPlay || !visible) return;
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      if (dt > 0) {
        setQ((current) => {
          const start = Math.min(max, Math.max(min, current));
          const next = start + direction.current * speed * dt;
          if (periodic) return next >= max ? min + ((next - min) % (max - min)) : next;
          if (next >= max) direction.current = -1;
          if (next <= min) direction.current = 1;
          return Math.min(max, Math.max(min, next));
        });
      }
      frame = requestAnimationFrame(tick);
    };
    direction.current = periodic ? 1 : direction.current;
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, canPlay, visible, min, max, periodic, speed]);

  return {
    q: Math.min(max, Math.max(min, q)),
    playing: playing && canPlay && visible,
    setPlaying,
    seek: (value) => {
      setPlaying(false);
      setQ(value);
    },
  };
}
