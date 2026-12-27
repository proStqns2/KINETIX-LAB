import { cn } from '@kinetix/ui';

/**
 * Éclat de confirmation posé sur une vue 3D quand un calcul aboutit.
 * Pur CSS : la clé React relance l'animation, aucun état à nettoyer.
 */
export function ResultFlash({
  token,
  tone = 'ok',
  className,
}: {
  /** Incrémenté à chaque exécution réussie ; 0 = aucun éclat. */
  token: number;
  tone?: 'ok' | 'danger';
  className?: string;
}) {
  if (token <= 0) return null;
  return (
    <span
      key={token}
      aria-hidden="true"
      data-testid="result-flash"
      data-tone={tone}
      className={cn('k-flash', className)}
    />
  );
}
