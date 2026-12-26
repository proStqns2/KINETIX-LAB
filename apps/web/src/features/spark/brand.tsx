/** Marque SI-Spark : l'image reste lisible sur les fonds clairs et sombres. */
export function SparkLogo({ className = 'size-10' }: { className?: string }) {
  return (
    <img
      src="/brand/si-spark-logo.png"
      alt=""
      aria-hidden="true"
      className={`shrink-0 rounded-xl bg-white object-contain p-1.5 ${className}`}
    />
  );
}
