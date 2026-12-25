import { cn } from '@kinetix/ui';
import { type MediaEntry, mediaUrl } from '@/lib/media';

interface PageBackdropProps {
  image: MediaEntry;
  className?: string;
}

/** Fond décoratif derrière un atelier : le voile garde les contrôles et le texte lisibles. */
export function PageBackdrop({ image, className }: PageBackdropProps) {
  const source = mediaUrl(image);
  if (!source) return null;
  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 -z-10 overflow-hidden', className)}
    >
      <img src={source} alt="" loading="lazy" className="size-full object-cover object-center opacity-35" />
      <div className="page-watermark" aria-hidden="true" />
      <div className="absolute inset-0 bg-canvas/60" />
      <div className="absolute inset-0 bg-linear-to-b from-canvas/20 via-canvas/45 to-canvas/80" />
    </div>
  );
}
