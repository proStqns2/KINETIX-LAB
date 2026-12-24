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
  text: 'Les modules SI-Spark, Agents et Modélisation par agents sont déjà disponibles.',
  path: '/',
  label: 'Voir les modules disponibles',
};

/** Contenu éditorial chargé avec le chunk lazy des pages « bientôt ». */
export const SOON_CONTENT: Readonly<Record<string, SoonContent>> = {
  '/cinematique': {
    features: [
      'Un parcours guidé en sept étapes, du modèle cinématique au bilan.',
      'Une animation et des exports relus avec les grandeurs calculées.',
      'Une synthèse des vérifications à faire avant de partager le modèle.',
    ],
  },
  '/liaisons': {
    features: [
      'Les torseurs et les conditions géométriques normalisés ISO 3952.',
      'Un graphe lisible des contacts entre les solides.',
      'Une analyse des assemblages internes et des liaisons équivalentes.',
    ],
  },
  '/sysml': {
    features: [
      'Des diagrammes de blocs et cas d’utilisation reliés au modèle cinématique.',
      'Une traçabilité entre les exigences et les mécanismes.',
      'Des exports de diagrammes pour la documentation technique.',
    ],
    available: {
      text: 'SI-Spark fournit déjà le modèle cinématique qui servira de base aux diagrammes SysML.',
      path: '/spark',
      label: 'Ouvrir SI-Spark',
    },
  },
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
  '/cad-3d': {
    features: [
      'La modélisation des solides à partir du modèle cinématique.',
      'Des repères, des dimensions et des contraintes éditables.',
      'Une validation des grandeurs avant tout export CAO.',
    ],
    available: {
      text: 'SI-Spark calcule et dessine déjà les mécanismes en 2D ; la CAO 3D reste à construire.',
      path: '/spark',
      label: 'Ouvrir SI-Spark',
    },
  },
  '/ide-3d': {
    features: [
      'L’édition du modèle 3D par du code lisible.',
      'Une prévisualisation et une relecture avant validation.',
      'Le recalcul des grandeurs après chaque modification.',
    ],
    available: {
      text: 'L’éditeur de workflows est disponible ; il ne génère pas encore de modèle 3D.',
      path: '/system-design/modeling-agents',
      label: 'Ouvrir l’éditeur',
    },
  },
  '/simlab': {
    features: [
      'Une simulation au-delà de l’animation actuellement disponible.',
      'Des tracés des grandeurs au fil du temps.',
      'La comparaison de différentes configurations.',
    ],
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
  '/exports': {
    features: [
      'Un espace unique pour retrouver les exports du laboratoire.',
      'Une prévisualisation et un nommage avant le téléchargement.',
      'Le rattachement des fichiers aux configurations partagées.',
    ],
  },
  '/settings': {
    features: [
      'Des préférences centralisées au même endroit.',
      'Le choix du thème et des options d’affichage.',
      'La sauvegarde et la restauration de vos réglages.',
    ],
  },
};

export const SOON_FALLBACK: SoonContent = {
  features: ['La feuille de route détaillée sera publiée avec la prochaine version de ce module.'],
  available: DEFAULT_SOON_AVAILABLE,
};
