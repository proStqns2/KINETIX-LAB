export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" width={28} height={28} aria-hidden="true" fill="none" className={className}>
      <path
        d="M12.5 15 9 23.500M19.500 15 23 23.500M6.500 24h19M10 27.500l2.500-3.500M15 27.500l2.500-3.500M20 27.500l2.500-3.500"
        stroke="var(--k-ink-muted)"
        strokeWidth="2"
      />
      <circle cx="16" cy="11" r="5" stroke="var(--k-accent)" strokeWidth="2.800" />
    </svg>
  );
}
