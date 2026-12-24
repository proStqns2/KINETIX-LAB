/**
 * Manifeste des médias tiers. Un média absent du dépôt n'est pas une erreur : la page affiche
 * alors son fond dessiné. Pour remplacer l'image, déposez un autre fichier du même nom.
 */
const files = import.meta.glob<string>('../media/*.{webp,avif,jpg}', {
  eager: true,
  query: '?url',
  import: 'default',
});

export interface MediaEntry {
  file: string;
  title: string;
  /** « confirmed » seulement après validation écrite de Ryad Yazidi. Voir docs/credits.md. */
  rights: 'confirmed' | 'unconfirmed';
}

export const MEDIA = {
  homeBackground: { file: 'home-background.webp', title: "Fond de la page d'accueil", rights: 'unconfirmed' },
} as const satisfies Record<string, MediaEntry>;

export const mediaUrl = (entry: MediaEntry): string | null => files[`../media/${entry.file}`] ?? null;
