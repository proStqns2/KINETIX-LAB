import { cn } from '@kinetix/ui';
import { type CSSProperties, type ElementType, type ReactNode, useEffect, useRef, useState } from 'react';
import { staggerDelay } from './spring';

const VARIANTS = {
  up: 'k-reveal',
  left: 'k-reveal k-reveal-left',
  right: 'k-reveal k-reveal-right',
  scale: 'k-reveal k-reveal-scale',
  fade: 'k-reveal',
} as const;

export interface RevealProps {
  children: ReactNode;
  /** Décalage en millisecondes ; `index` le calcule depuis la position dans une liste. */
  delay?: number;
  index?: number;
  variant?: keyof typeof VARIANTS;
  as?: ElementType;
  once?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** Apparition au défilement : rien n'est animé avant d'entrer dans la fenêtre. */
export function Reveal({
  children,
  delay,
  index,
  variant = 'up',
  as: Tag = 'div',
  once = true,
  className,
  style,
}: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            if (once) observer.disconnect();
          } else if (!once) {
            setVisible(false);
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [once]);

  const offset = delay ?? (index === undefined ? 0 : staggerDelay(index));
  return (
    <Tag
      ref={ref}
      data-visible={visible ? 'true' : 'false'}
      className={cn(VARIANTS[variant], className)}
      style={{ ...style, ['--k-delay' as string]: `${offset}ms` }}
    >
      {children}
    </Tag>
  );
}
