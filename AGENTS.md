# Règles de travail

KINETIX LAB est un laboratoire de mécanique dans le navigateur. Règle première : rien n'est simulé.
Un bouton agit, une URL répond, un nombre est calculé. Ce qui n'est pas fini porte « bientôt ».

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
