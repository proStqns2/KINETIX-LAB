import { type CSSProperties, type ImgHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@kinetix/ui';

interface ImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  /** Mode « fill » : l'image remplit son contenant positionné. */
  fill?: boolean;
  priority?: boolean;
  sizes?: string;
  unoptimized?: boolean;
  children?: ReactNode;
}

/**
 * Remplacement de `next/image` pour l'environnement Vite.
 * Gère le mode `fill` (contenant positionné) et rend une balise `<img>` standard,
 * optimisée par le navigateur et le CDN Vercel.
 */
export function Image({ fill, priority, sizes, unoptimized, className, style, children, ...props }: ImageProps) {
  const computedStyle: CSSProperties = { ...style };
  if (fill) {
    computedStyle.position = 'absolute';
    computedStyle.inset = 0;
    computedStyle.width = '100%';
    computedStyle.height = '100%';
    computedStyle.objectFit = 'cover';
  }
  return (
    <img
      className={cn(fill && 'next-image-fill', className)}
      {...props}
      style={computedStyle}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
    >
      {children}
    </img>
  );
}

export default Image;
