import { cn } from '@kinetix/ui';
import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from 'react';

export interface TabItem<T extends string> {
  id: T;
  label: string;
  icon?: ReactNode;
}

export interface AnimatedTabsProps<T extends string> {
  items: readonly TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
  label: string;
  className?: string;
}

/**
 * Onglets accessibles (rôle tablist, flèches) dont l'indicateur glisse :
 * la position est mesurée sur le bouton actif puis animée en CSS.
 */
export function AnimatedTabs<T extends string>({
  items,
  value,
  onChange,
  label,
  className,
}: AnimatedTabsProps<T>) {
  const listRef = useRef<HTMLDivElement | null>(null);
  const [indicator, setIndicator] = useState({ x: 0, width: 0 });

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const index = items.findIndex((item) => item.id === value);
    const measure = () => {
      const active = list.querySelectorAll<HTMLElement>('[role="tab"]')[index];
      if (!active) return;
      setIndicator({ x: active.offsetLeft, width: active.offsetWidth });
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(list);
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [value, items]);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const next = items[(index + delta + items.length) % items.length];
    if (next) onChange(next.id);
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      className={cn('k-tabs', className)}
      style={{ ['--k-tab-x' as string]: `${indicator.x}px`, ['--k-tab-w' as string]: `${indicator.width}px` }}
    >
      <span className="k-tabs-indicator" aria-hidden="true" />
      {items.map((item, index) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={item.id === value}
          tabIndex={item.id === value ? 0 : -1}
          onClick={() => onChange(item.id)}
          onKeyDown={(event) => onKeyDown(event, index)}
          className="k-tab inline-flex items-center gap-1.5"
        >
          {item.icon}
          {item.label}
        </button>
      ))}
    </div>
  );
}
