import { cn } from '@kinetix/ui';

const logoMask = {
  WebkitMaskImage: 'url("/brand/logo.svg")',
  maskImage: 'url("/brand/logo.svg")',
  WebkitMaskPosition: 'center',
  maskPosition: 'center',
  WebkitMaskRepeat: 'no-repeat',
  maskRepeat: 'no-repeat',
  WebkitMaskSize: 'contain',
  maskSize: 'contain',
} as const;

/** Marque vectorielle monochrome : la couleur suit le thème sans dupliquer l'asset. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn('inline-block shrink-0 bg-current text-ink', className ?? 'size-7')}
      style={logoMask}
    />
  );
}
