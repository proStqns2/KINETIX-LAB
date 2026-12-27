import { X } from 'lucide-react';
import { Dialog as Radix } from 'radix-ui';
import type { ReactNode } from 'react';
import { cn } from './cn';

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  /** `side` : tiroir latéral ; `fullscreen` : introduction ou atelier sans chrome. */
  layout?: 'center' | 'side' | 'fullscreen';
  /** Image décorative de fond ; le contenu garde un voile pour rester lisible. */
  backgroundImage?: string;
  children: ReactNode;
}

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  layout = 'center',
  backgroundImage,
  children,
}: DialogProps) {
  return (
    <Radix.Root open={open} onOpenChange={onOpenChange}>
      <Radix.Portal>
        <Radix.Overlay
          className={cn('fixed inset-0 bg-sunken/80', layout === 'fullscreen' ? 'z-intro' : 'z-modal')}
        />
        <Radix.Content
          {...(description ? {} : { 'aria-describedby': undefined })}
          style={
            backgroundImage
              ? {
                  backgroundImage: `url(${backgroundImage})`,
                  backgroundPosition: 'center',
                  backgroundSize: 'cover',
                }
              : undefined
          }
          className={cn(
            'fixed flex flex-col border border-line bg-surface text-ink shadow-2xl',
            layout === 'fullscreen'
              ? 'inset-0 z-intro overflow-hidden border-0 bg-canvas dot-grid'
              : 'z-modal',
            layout === 'center' &&
              'top-[12vh] left-1/2 max-h-[76vh] w-[min(40rem,calc(100vw-2rem))] -translate-x-1/2 overflow-hidden rounded-lg',
            layout === 'side' && 'inset-y-0 right-0 w-[min(22rem,calc(100vw-3rem))]',
          )}
        >
          <div
            className={cn(
              'relative flex items-start justify-between gap-4 border-line border-b px-5 py-4',
              backgroundImage && 'border-0 bg-canvas/75 backdrop-blur-sm',
            )}
          >
            <div>
              <Radix.Title className="font-semibold text-lg">{title}</Radix.Title>
              {description && (
                <Radix.Description className="mt-1 text-ink-muted text-sm">{description}</Radix.Description>
              )}
            </div>
            <Radix.Close
              aria-label="Fermer"
              className="-mt-1 -mr-2 grid size-10 shrink-0 place-items-center rounded-md text-ink-muted hover:bg-elevated hover:text-ink"
            >
              <X size={18} aria-hidden="true" />
            </Radix.Close>
          </div>
          <div
            className={cn(
              'relative min-h-0 overflow-y-auto',
              layout === 'fullscreen' && 'flex flex-1 flex-col',
            )}
          >
            {children}
          </div>
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}
