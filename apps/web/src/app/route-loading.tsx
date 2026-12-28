/**
 * Skeleton dimensionné utilisé comme fallback de chargement des ateliers
 * dynamiques (`next/dynamic`). Il remplit la hauteur de la vue cible avec une
 * grille de blocs en shimmer, pour éviter le CLS d'un fond vide qui bascule
 * brutalement vers le rendu réel.
 */
export function RouteLoading() {
  return (
    <div
      role="status"
      aria-label="Chargement de l’atelier"
      className="flex min-h-48 flex-1 flex-col gap-4 p-6"
    >
      <div className="h-6 w-2/3 animate-pulse rounded-md bg-elevated" />
      <div className="h-4 w-1/2 animate-pulse rounded-md bg-elevated" />
      <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-32 animate-pulse rounded-xl bg-elevated" />
        <div className="h-32 animate-pulse rounded-xl bg-elevated" />
        <div className="h-32 animate-pulse rounded-xl bg-elevated" />
        <div className="h-48 animate-pulse rounded-xl bg-elevated" />
        <div className="h-48 animate-pulse rounded-xl bg-elevated" />
        <div className="h-48 animate-pulse rounded-xl bg-elevated" />
      </div>
      <div className="h-4 w-1/3 animate-pulse rounded-md bg-elevated" />
    </div>
  );
}
