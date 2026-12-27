export interface SoonAvailable {
  text: string;
  path: string;
  label: string;
}

export interface SoonContent {
  /** Objectifs futurs : ils ne décrivent pas une exécution déjà disponible. */
  features: readonly string[];
  /** Repli lorsque le registre ne fournit pas encore de lien « meanwhile ». */
  available?: SoonAvailable;
}

export const DEFAULT_SOON_AVAILABLE: SoonAvailable = {
  text: 'Les modules SI-Spark, Agents IA et Modélisation par agents sont déjà disponibles.',
  path: '/',
  label: 'Voir les modules disponibles',
};

/** Contenu éditorial chargé avec le chunk lazy des pages « bientôt ». */
export const SOON_CONTENT: Readonly<Record<string, SoonContent>> = {
  '/sysml-advanced': {
    features: [
      'Des exigences paramétriques et leurs contraintes.',
      'Une traçabilité entre exigences, modèles et exports.',
      'Une relecture humaine avant toute validation du modèle.',
    ],
    available: {
      text: 'L’éditeur permet déjà de structurer des workflows ; la traçabilité SysML reste à construire.',
      path: '/system-design/modeling-agents',
      label: 'Ouvrir l’éditeur de workflows',
    },
  },
  '/system-design': {
    features: [
      'La modélisation des architectures système et de leurs interfaces.',
      'Le lien entre les agents, les mécanismes et les exports.',
      'Une documentation des choix d’architecture.',
    ],
  },
  '/multi-work': {
    features: [
      'Plusieurs ateliers ouverts côte à côte.',
      'Le partage d’un même modèle entre les vues.',
      'La synchronisation des modifications avec relecture.',
    ],
    available: {
      text: 'L’éditeur permet déjà de travailler sur un workflow à la fois.',
      path: '/system-design/modeling-agents',
      label: 'Ouvrir l’éditeur',
    },
  },
};

export const SOON_FALLBACK: SoonContent = {
  features: ['La feuille de route détaillée sera publiée avec la prochaine version de ce module.'],
  available: DEFAULT_SOON_AVAILABLE,
};
