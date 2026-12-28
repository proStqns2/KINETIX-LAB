import { cn } from '@kinetix/ui';
import Image from '@/shared/image';
import { type MediaEntry, mediaUrl } from '@/lib/media';

interface PageBackdropProps {
  image: MediaEntry;
  className?: string;
  priority?: boolean;
}

/** Fond décoratif pleine page ; le voile technique garde les contrôles lisibles. */
export function PageBackdrop({ image, className, priority = false }: PageBackdropProps) {
  const source = mediaUrl(image);
  if (!source) return null;
  return (
    <div aria-hidden="true" className={cn('page-backdrop', className)}>
      <Image
        src={source}
        alt=""
        fill
        sizes="100vw"
        priority={priority}
        unoptimized
        className="page-backdrop-image"
      />
      <div className="page-backdrop-veil" />
      <div className="page-watermark" aria-hidden="true" />
    </div>
  );
}
