import agentsBackground from '../media/agents-background.webp?url';
import sparkIntro from '../media/spark-intro.webp?url';
import workflowBackground from '../media/workflow-background.webp?url';

/**
 * Manifeste des médias publiés. Ne jamais importer un fichier non confirmé : même s'il est ignoré
 * par Git dans un sandbox, Vite le rendrait accessible dans le build. Après autorisation écrite,
 * ajoutez son import `?url` ici et passez `rights` à `confirmed`.
 */
const files: Record<string, string> = {
  '../media/agents-background.webp': agentsBackground,
  '../media/spark-intro.webp': sparkIntro,
  '../media/workflow-background.webp': workflowBackground,
};

export interface MediaEntry {
  file: string;
  title: string;
  /** « confirmed » seulement après validation écrite de Ryad Yazidi. Voir docs/credits.md. */
  rights: 'confirmed' | 'unconfirmed';
}

export const MEDIA = {
  homeBackground: { file: 'home-background.webp', title: "Fond de la page d'accueil", rights: 'unconfirmed' },
  sparkIntro: {
    file: 'spark-intro.webp',
    title: 'Introduction plein écran de SI-Spark',
    rights: 'confirmed',
  },
  agentsBackground: { file: 'agents-background.webp', title: 'Fond de la page Agents', rights: 'confirmed' },
  workflowBackground: {
    file: 'workflow-background.webp',
    title: 'Fond de Modélisation par agents',
    rights: 'confirmed',
  },
} as const satisfies Record<string, MediaEntry>;

export const mediaUrl = (entry: MediaEntry): string | null =>
  entry.rights === 'confirmed' ? (files[`../media/${entry.file}`] ?? null) : null;
