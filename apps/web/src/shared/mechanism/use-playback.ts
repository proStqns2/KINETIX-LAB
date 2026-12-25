import type { Driver } from '@kinetix/domain-kinematics';
import { type RefObject, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '@/shared/use-reduced-motion';

export interface Playback {
  q: number;
  playing: boolean;
  speed: number;
  setPlaying: (playing: boolean) => void;
  setSpeed: (speed: number) => void;
  seek: (q: number) => void;
  step: (delta: number) => void;
  reset: () => void;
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
  const [speedMultiplier, setSpeedMultiplier] = useState(1);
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
          const next = start + direction.current * speed * speedMultiplier * dt;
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
  }, [playing, canPlay, visible, min, max, periodic, speed, speedMultiplier]);

  return {
    q: Math.min(max, Math.max(min, q)),
    playing: playing && canPlay && visible,
    speed: speedMultiplier,
    setPlaying,
    setSpeed: (value) => setSpeedMultiplier([0.25, 0.5, 1, 2].includes(value) ? value : 1),
    seek: (value) => {
      setPlaying(false);
      setQ(value);
    },
    step: (delta) => {
      setPlaying(false);
      setQ((current) => {
        const next = current + delta;
        if (periodic && max > min) return min + ((((next - min) % (max - min)) + (max - min)) % (max - min));
        return Math.min(max, Math.max(min, next));
      });
    },
    reset: () => {
      setPlaying(false);
      direction.current = 1;
      setQ(min);
    },
  };
}
