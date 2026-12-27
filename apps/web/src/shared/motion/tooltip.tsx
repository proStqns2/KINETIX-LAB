import { cn } from '@kinetix/ui';
import { type ReactNode, useId } from 'react';

/**
 * Info-bulle affichée par CSS (`group-hover` et `group-focus-within`) : le clavier
 * obtient la même information que la souris, sans aucun écouteur JavaScript.
 */
export function Tooltip({
  label,
  children,
  side = 'top',
  className,
}: {
  label: string;
  children: ReactNode;
  side?: 'top' | 'bottom';
  className?: string;
}) {
  const id = useId();
  return (
    <span className="group relative inline-flex">
      <span aria-describedby={id}>{children}</span>
      <span
        role="tooltip"
        id={id}
        className={cn(
          'k-tooltip pointer-events-none left-1/2 w-max max-w-[min(20rem,80vw)] -translate-x-1/2 opacity-0',
          'group-focus-within:opacity-100 group-hover:opacity-100',
          side === 'top' ? 'bottom-[calc(100%+6px)]' : 'top-[calc(100%+6px)]',
          className,
        )}
      >
        {label}
      </span>
    </span>
  );
}
