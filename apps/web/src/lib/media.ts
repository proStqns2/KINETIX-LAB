/** Médias fournis pour ce chantier et publiés dans `public/media`. */
export interface MediaEntry {
  src: string;
  title: string;
  rights: 'confirmed' | 'unconfirmed';
}

/** Correspondance demandée : accueil, Agents IA, puis Work & Build et Simulations. */
export const MEDIA = {
  homeBackground: {
    src: '/media/fond-1.webp',
    title: "Fond plein écran de l'accueil",
    rights: 'confirmed',
  },
  sparkIntro: {
    src: '/media/fond-2.webp',
    title: 'Introduction plein écran de SI-Spark',
    rights: 'confirmed',
  },
  agentsBackground: {
    src: '/media/fond-agents-ai.png',
    title: 'Fond plein écran des Agents IA',
    rights: 'confirmed',
  },
  thermalBackground: {
    src: '/media/fond-thermal-lab.png',
    title: 'Fond plein écran du Thermal Lab',
    rights: 'confirmed',
  },
  workflowBackground: {
    src: '/media/fond-3.webp',
    title: 'Fond de Modélisation par agents',
    rights: 'confirmed',
  },
  projectBackground: {
    src: '/media/fond-3.webp',
    title: 'Fond plein écran de Work & Build',
    rights: 'confirmed',
  },
  simulationBackground: {
    src: '/media/fond-3.webp',
    title: 'Fond plein écran des simulations',
    rights: 'confirmed',
  },
} as const satisfies Record<string, MediaEntry>;

export const mediaUrl = (entry: MediaEntry): string | null =>
  entry.rights === 'confirmed' ? entry.src : null;
