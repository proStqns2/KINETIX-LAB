# Règles de travail

KINETIX LAB est un laboratoire de mécanique dans le navigateur. Règle première : rien n'est simulé.
Un bouton agit, une URL répond, un nombre est calculé. Ce qui n'est pas fini porte « bientôt ».

**Source de vérité : [`docs/MASTER_PLAN.md`](docs/MASTER_PLAN.md)** — le plan maître intégral (R1 à R10,
phases P0 à P6). Relis-le avant d'agir. Ce fichier en résume les règles ; en cas de conflit, le plan fait foi.

## Phases et validation

- Une phase = un rapport chiffré avec « Ce qui ne marche pas encore » + validation écrite de Ryad Yazidi
  avant la phase suivante (R8). Pas de big bang : petites PR, site déployable à chaque étape (R2).
- « Terminé » exige une preuve en production sur `https://kinetix-lab-eta.vercel.app` : SHA visible via
  `/api/version` et le pied de page, tests verts, console sans erreur (R1). « Ça marche en local » ne compte pas.
- Chaque décision structurante (framework, langage, Vercel, média, hébergement) : 2 options chiffrées avec
  risques et coûts, puis un ADR dans `docs/adr/` (R3, R9). Si une consigne est risquée ou impossible, le dire
  et proposer 2 alternatives. Si un accès manque (clé, appareil, dépôt), le dire explicitement (R10).
- Nouvel outil : RFC + grille notée + spike mesuré + pilote derrière feature flag + entrée dans le registre
  des frameworks (plan §7.4). Jamais deux outils pour un même rôle.
- Anti-bloat (plan §7.5) : ne jamais copier intégralement un dépôt tiers géant ; extraire seulement patterns,
  templates et algorithmes pertinents, licences notées dans `docs/credits.md`.

## Avant d'ouvrir une PR

`pnpm check` (lint, types, frontières, tests, build, poids, secrets), puis `pnpm test:e2e`. Les tests de
navigateur échouent au premier message d'erreur en console, au premier débordement et à la première faute WCAG AA.

## Règles

- Un seul outil par rôle. Modules de moins de 400 lignes. Un choix de structure donne un ADR dans `docs/adr/`.
- Aucun résultat écrit en dur, aucun `catch` muet, aucun badge non vérifié.
- Accord écrit de Ryad Yazidi avant : supprimer une branche, un fichier, un projet, un domaine ou une variable ;
  réécrire l'historique ; publier un média tiers.
- Secrets : variables d'environnement du serveur seulement. Une clé trouvée se signale sans être recopiée.
- Un LLM ne fournit jamais de SVG ni de HTML. Il propose une topologie, validée par `MechanismSpec` ; m et h sont recalculés.
- `/api/ai/health` est la seule source de l'état de l'IA. Un appel dure 5 s au plus, tous essais compris.
- Couleurs, tailles et z-index viennent de `packages/tokens/tokens.json`. Pas de `!important`. Texte de 12 px au moins.
- Interface en français, avec « vous ». Une seule URL par module, déclarée dans `packages/lab-registry`.

## Où va le code

| Dossier                        | Contenu                                               | Ne dépend pas de  |
| ------------------------------ | ----------------------------------------------------- | ----------------- |
| `packages/domain-kinematics`   | Liaisons, mobilité, mécanismes                        | React, navigateur |
| `packages/spark-core`          | Lecture d'une phrase, contrats d'API                  | React, navigateur |
| `packages/agents-core`         | Workflows, exécution, évaluation                      | React, navigateur |
| `packages/tokens`, `ui`, `viz` | Jetons, composants, dessin                            | pages             |
| `services/api`                 | Routes `/api`, disjoncteur, quotas                    | site              |
| `apps/web`                     | Pages ; une fonctionnalité n'en importe pas une autre | serveur           |

`pnpm check:boundaries` vérifie ce tableau.
