/**
 * Manifeste des médias publiés. Ne jamais importer un fichier non confirmé : même s'il est ignoré
 * par Git dans un sandbox, Vite le rendrait accessible dans le build. Après autorisation écrite,
 * ajoutez son import `?url` ici et passez `rights` à `confirmed`.
 */
const files: Record<string, string> = {};

export interface MediaEntry {
  file: string;
  title: string;
  /** « confirmed » seulement après validation écrite de Ryad Yazidi. Voir docs/credits.md. */
  rights: 'confirmed' | 'unconfirmed';
}

export const MEDIA = {
  homeBackground: { file: 'home-background.webp', title: "Fond de la page d'accueil", rights: 'unconfirmed' },
} as const satisfies Record<string, MediaEntry>;

export const mediaUrl = (entry: MediaEntry): string | null =>
  entry.rights === 'confirmed' ? (files[`../media/${entry.file}`] ?? null) : null;
