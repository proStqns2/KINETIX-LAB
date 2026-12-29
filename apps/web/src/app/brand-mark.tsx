import { cn } from '@kinetix/ui';
import Image from '@/shared/image';

const logoMask = {
  WebkitMaskImage: 'url("/brand/ryad-industries.png")',
  maskImage: 'url("/brand/ryad-industries.png")',
  WebkitMaskPosition: 'center',
  maskPosition: 'center',
  WebkitMaskRepeat: 'no-repeat',
  maskRepeat: 'no-repeat',
  WebkitMaskSize: 'contain',
  maskSize: 'contain',
} as const;

/** Logo RYAD INDUSTRIES (PNG à fond transparent, format large) : masque monochrome, la couleur suit le thème. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn('inline-block shrink-0 bg-current text-ink', className ?? 'h-6 w-44')}
      style={logoMask}
    />
  );
}

/** Marque SI-Spark : l'image reste lisible sur les fonds clairs et sombres. */
export function SparkLogo({ className = 'size-10' }: { className?: string }) {
  return (
    <Image
      src="/brand/si-spark-logo.png"
      alt=""
      aria-hidden="true"
      width={512}
      height={512}
      unoptimized
      className={`shrink-0 rounded-xl bg-white object-contain p-1.5 ${className}`}
    />
  );
}
