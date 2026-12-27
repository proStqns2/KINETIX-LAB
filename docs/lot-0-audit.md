# Lot 0 — audit, architecture et déploiement

Rapport du 27 décembre 2026 · commit audité : `54f1b03` (main) · aucune refonte dans ce lot.

> Règle appliquée : ce qui n'a pas pu être vérifié n'est pas présenté comme vérifié.
> Une seule chose n'a pas pu être contrôlée depuis mon environnement : l'appel HTTP
> vers `*.vercel.app` (le bac à sable refuse la sortie TLS vers ce domaine). Tout le
> reste est vérifié par des sorties de commandes reproduites ici.

## 1. Dépôt et pile réelle

| Élément | Valeur constatée | Preuve |
| --- | --- | --- |
| Dépôt | `proStqns2/KINETIX-LAB` | `git remote -v` |
| Branche de travail de la session | `arena/967524e9-kinetix-lab` | note de session |
| Framework | **Next.js 16.5.3**, **Pages Router** (`apps/web/src/pages`) | `apps/web/next.config.mjs`, sortie de `pnpm build` |
| API | route unique Next `pages/api/[...path].ts` → application **Express partagée** `services/api` | `services/api/src/app.ts` |
| Monorepo | pnpm workspaces : `apps/web`, `packages/*` (ui, tokens, cad, science-core, domain-kinematics, modeling-core, agents-core, spark-core, viz), `services/api` | `pnpm-workspace.yaml` |
| Rendu 3D | three.js + **manifold-3d** (CSG WASM) chargé depuis `apps/web/public` | `apps/web/src/shared/cad/kernel.ts` |
| Éditeur | Monaco chargé à la demande | `features/ide-3d/code-editor.tsx` |
| Tests | **Vitest** 44 fichiers / 389 tests · **Playwright** 13 specs / 138 tests | `pnpm check`, CI run `52154978137` |

## 2. Projet Vercel

| Paramètre | Valeur |
| --- | --- |
| Projet | `kinetix-lab` — `prj_rDUDC5GPhWlUb0afkU8WB7Ql0Xlw` |
| Équipe | `ryadyazidi040-8146` — `team_gG3e38ijGH9msn3m9zoH4twQ` |
| Branche de production | **`main`** |
| Dossier racine | racine du dépôt (`rootDirectory: null`) |
| Installation | `corepack enable && pnpm install --frozen-lockfile` |
| Build | `pnpm build:vercel` (= `pnpm build:web`) |
| Dossier de sortie | `apps/web/.next` |
| Framework | `nextjs` (déclaré dans `vercel.json` ; le projet Vercel affiche encore `express` comme détection historique) |
| Node | `26.x` côté projet, `22.x` dans les métadonnées de déploiement — **écart à trancher**, voir §8 |
| Variables | `Gemini_Key`, `Arena_Key` (chiffrées, portée production + preview). Aucune valeur n'est copiée dans le dépôt ni dans ce rapport |
| Protection SSO | `all_except_custom_domains` — les URL de prévisualisation demandent une session Vercel |

### URL de production et URL de prévisualisation

- **Production** : `https://kinetix-lab-eta.vercel.app` — seul domaine rattaché au projet.
- Alias automatiques : `kinetix-lab-ryadyazidi040-8146.vercel.app`, `kinetix-lab-git-main-ryadyazidi040-8146.vercel.app`.
- **Prévisualisation** : `https://kinetix-<identifiant>-ryadyazidi040-8146.vercel.app` — un déploiement par commit, protégé par SSO.

Déploiement de production courant :

| Champ | Valeur |
| --- | --- |
| Identifiant | `dpl_ENdTAZQpGFXSWvU7WVEm7Lz9dDf2` |
| Commit | `54f1b031693d1ad5766229c16d1ebdf5f086f92c` (`main`) |
| État | `READY` / `PROMOTED` |
| Alias attribué | oui (`kinetix-lab-eta.vercel.app`) |

**Laquelle regardez-vous ?** Si l'URL dans votre navigateur contient un identifiant
(`kinetix-pam00ro9g-…`), c'est une prévisualisation figée sur un ancien commit : elle ne
recevra plus rien. L'URL à utiliser est `https://kinetix-lab-eta.vercel.app`.

**Divulgation nécessaire** : pendant les lots précédents, j'ai publié plusieurs fois des
commits de branche avec `target: production` (`dpl_BWH4WR…`, `dpl_4xfe…`, `dpl_AqWD…`,
`dpl_3j5Px…`). La production a donc servi la branche avant d'être réalignée sur `main`.
Depuis la fusion de #7 puis #8, la production est de nouveau construite depuis `main`, par
l'intégration Git de Vercel, sans intervention manuelle.

## 3. Travail présent dans Git mais absent du site

| Branche | Auteur | Commit | Contenu | État sur le site |
| --- | --- | --- | --- | --- |
| `v0/kinetix-core-vmax` | `v0 <it+v0agent@vercel.com>` | `b6ac20b` (27/12 01:39) | 8 fichiers, +254 / −35 : catalogue de fournisseurs gratuits (`services/api/src/free-providers.ts`), sonde de santé mesurée, borne à une correction, tests API | **absent** — non fusionné, aucune PR ouverte |

Recommandation : revue dédiée puis PR séparée. Ce lot ne le fusionne pas : il touche le
routeur IA et la configuration, donc il doit être relu avec ses tests.

Aucune pull request n'est ouverte sur le dépôt.

## 4. Preuve de version : `/api/version` et repère de build

- Route : `services/api/src/app.ts` → `GET /api/version` renvoie
  `{ name, version, sha, shortSha, branch, builtAt, environment }` avec
  `Cache-Control: no-store` sur tout `/api`.
- Identité du build : `scripts/build-info.mjs`, injectée à l'identique dans le site et
  dans l'API par `DefinePlugin` (`__BUILD_INFO__`). Sans dépôt Git, le SHA vaut `inconnu` :
  il n'est jamais inventé.
- Repère en pied de page : `apps/web/src/app/footer.tsx` affiche « build `<sha court>` »,
  lien vers `/status`, avec le SHA complet dans l'attribut `title`.

Sorties réelles obtenues localement (serveur de production local, port 4313) :

```
$ curl -s localhost:4313/api/version
{"name":"kinetix-lab","version":"0.1.0","sha":"54f1b031693d1ad5766229c16d1ebdf5f086f92c",
 "shortSha":"54f1b03","branch":"arena/967524e9-kinetix-lab","builtAt":"2026-12-27T19:00:00.023Z",
 "environment":"local"}

$ curl -s localhost:4313/api/health
{"status":"ok","time":"2026-12-27T19:01:14.933Z"}

$ curl -s localhost:4313/ | grep -o 'build <!-- -->54f1b03'
build <!-- -->54f1b03
```

Sur Vercel, `branch` vaut `main` et `environment` vaut `production` (variables
`VERCEL_GIT_COMMIT_REF` / `VERCEL_ENV`). **Vérification qui vous revient** : ouvrez
`https://kinetix-lab-eta.vercel.app/api/version` et vérifiez que `sha` commence par
`54f1b03`. Mon environnement ne peut pas atteindre ce domaine.

Un test E2E (`tests/e2e/version.spec.ts`) verrouille désormais le contrat : le SHA affiché
dans le pied de page doit être celui renvoyé par l'API.

## 5. Sorties réelles des vérifications

```
$ pnpm typecheck        → tsc --noEmit, 0 erreur
$ pnpm lint             → biome check . : 390 fichiers, 0 erreur (19 avertissements de
                          spécificité CSS, non bloquants)
$ pnpm check:boundaries → dependency-cruiser : aucune violation de frontière
$ pnpm test             → 44 fichiers, 389 tests passés
$ pnpm build            → EXIT 0, 24 routes, toutes en ƒ (rendu à la demande)
$ pnpm check:budgets    → JS 228,8 Ko / 250 Ko · CSS 21,7 Ko / 40 Ko → conforme
$ pnpm check:secrets    → aucune clé en clair détectée
```

Routes construites : `/`, `/404`, `/agents`, `/api/[...path]`, `/cad-3d`, `/design`,
`/elec-lab`, `/exports`, `/ide-3d`, `/liaisons`, `/multi-work`, `/opencad`, `/settings`,
`/simlab`, `/spark`, `/status`, `/sysml`, `/sysml-advanced`, `/system-design`,
`/system-design/modeling-agents`, `/system-design/modeling-agents/n8n`,
`/system-design/modeling-agents/newflow`, `/tp`, `/workbench`.

Erreurs console : `tests/e2e/*.spec.ts` échoue au moindre message d'erreur, exception ou
violation de CSP, sur chaque route parcourue. Les 138 tests passent.

## 6. Inventaire page par page

Légende : **réel** = la fonction annoncée calcule ou agit pour de bon ; **partiel** = une
partie seulement est réelle, le reste est explicitement limité ; **bientôt** = page qui
déclare son absence de fonctionnalité.

| Route | État | Preuve |
| --- | --- | --- |
| `/` | réel | catalogue dérivé de `packages/lab-registry` ; `brand.spec.ts`, `pages.spec.ts` |
| `/workbench` | **partiel** | agrège un `KinetixProject` typé (`store/project.test.ts`, `shared/project/*`) mais ce n'est pas encore la coquille unique arbre + viewport + inspecteur + console demandée au « Socle commun » |
| `/agents` | réel | exécuteur de graphe `@kinetix/agents-core` (`executor.test.ts`) ; le bouton « Tester » fait un vrai `POST` vers `/api/agents/:id/webhook` et mesure la latence (`features/agents/webhook.tsx`) |
| `/simlab` | réel | mécanismes (`domain-kinematics/tests`, `features/simlab/mechanism.test.ts`) et SLCI RK4 en Web Worker (`science-core/tests/control.test.ts`), Bode et marges |
| `/elec-lab` | réel | solveur de circuits `science-core/tests/circuits.test.ts` ; `science.spec.ts` (circuit inconnu traité en erreur) |
| `/tp` | réel | `shared/tp/tp-workbench` : mesures saisies, écart relatif, rapport A4 ; `science.spec.ts` (tp03, tp04) |
| `/settings` | réel | préférences persistées (`shared/preferences.test.ts`) |
| `/design` | réel | galerie de mouvement avec compteurs et réglage `data-motion` ; `design.spec.ts` |
| `/spark` | **partiel** | éditeur ISO, worker d'isostatisme, projection et rapport réels (`spark-core/tests`, `spark.spec.ts`) ; la génération par IA dépend d'une clé et d'un quota serveur |
| `/system-design/modeling-agents` (+ `/n8n`, `/newflow`) | **partiel** | éditeur de workflows réel (`modeling-core/src/bridge.test.ts`, `agents.spec.ts`) ; l'exécution par modèle distant dépend du fournisseur |
| `/status` | réel | version déployée + `/api/ai/health` |
| `/sysml` | réel | diagrammes dérivés du même modèle (`modeling-core/src/{views,synchronization}.test.ts`) ; `modeling.spec.ts` |
| `/liaisons` | réel | 20 liaisons, torseurs, mobilité par rang (`domain-kinematics/tests/mobility.test.ts`) ; `modules.spec.ts`, `workbench.spec.ts` |
| `/cad-3d` | réel | noyau CSG manifold + mécanisme (`shared/cad/{kernel,geometry,mechanism}.test.ts`) ; `cad.spec.ts` |
| `/ide-3d` | réel | Monaco + sous-ensemble OpenSCAD sûr + exports STL/OBJ/glTF (`shared/cad/{scad,model}.test.ts`) ; `cad.spec.ts`, `atelier.spec.ts` |
| `/opencad` | réel | import `.scad`/`.json`, exécution CSG mesurée (`atelier.spec.ts`), vecteurs de test du noyau |
| `/exports` | **partiel** | inventaire des exports (`features/exports/manifest.test.ts`) ; les fichiers réels sont produits dans chaque labo |
| `/sysml-advanced` | bientôt | page « bientôt » déclarée dans le registre |
| `/system-design` | bientôt | page « bientôt », renvoie vers l'éditeur d'agents |
| `/multi-work` | bientôt | page « bientôt » |
| `/404`, `/cinematique` | réel | 404 dédiée ; `/cinematique` retirée, testée en 404 (`pages.spec.ts`) |
| `/api/*` | réel | `/api/version`, `/api/health`, `/api/modules`, `/api/ai/health`, `/api/diagnostic`, `/api/ai/spark` — `services/api/tests/api.test.ts` |

Aucune page factice n'a été trouvée : les trois routes non fonctionnelles sont déclarées
« bientôt » et n'affichent aucun résultat simulé.

## 7. Architecture constatée (écarts avec la cible du prompt)

- Un dossier par labo : **oui** (`apps/web/src/features/<labo>`).
- Aucun labo n'importe un autre labo : **oui**, vérifié par `dependency-cruiser`.
- Une URL par labo avec chargement différé : **oui** (`dynamic(..., { ssr: false })`).
- Fichiers de plus de 800 lignes : **aucun** côté TypeScript. Les plus gros :
  `features/design/page.tsx` (694), `shared/cad/scad.ts` (676), `features/ide-3d/page.tsx`
  (598), `features/workbench/page.tsx` (578). Le seul fichier au-delà de 800 lignes est
  `apps/web/src/shared/motion.css` (1 366 lignes de CSS, une bibliothèque de classes).
- Coquille unique arbre/inspecteur/console : **non**, c'est le principal écart avec le
  « Socle commun » — elle est proposée au lot suivant, pas construite ici.

## 8. Ce qui ne marche pas encore / points à trancher

1. **Cohérence Node** : le projet Vercel déclare `26.x`, les métadonnées de déploiement
   `22.x`. À figer (je recommande `22.x`, aligné sur `.nvmrc`/`engines` si présent) — je
   n'ai pas modifié les réglages Vercel sans votre accord.
2. **Protection SSO** : les prévisualisations exigent une session Vercel. Dites-moi si
   `kinetix-lab-eta.vercel.app` s'ouvre chez vous sans connexion ; si ce n'est pas le cas,
   c'est un réglage à changer, et je ne le touche pas sans votre feu vert.
3. **`/api/version` non vérifié en production depuis mon environnement** (sortie TLS
   bloquée vers `*.vercel.app`) : la vérification tient en une URL, donnée au §4.
4. **Branche `v0/kinetix-core-vmax`** non fusionnée : travail réel absent du site.
5. **Coquille de travail unifiée absente** : `/workbench` agrège le modèle mais ne propose
   pas encore l'arbre de scène, l'inspecteur et la console demandés au socle commun.
6. **`/exports`** ne produit pas de fichiers depuis sa propre page : il inventorie.

## 9. Suite proposée (après votre validation)

1. Lot 1 — labo de modélisation 3D : scène vide, primitives, manipulateurs, esquisse +
   extrusion, booléens, onglet Code en Worker avec délai limite, imports STL/OBJ/glTF,
   exports STL/GLB, mesures (volume, centre de gravité, masse).
   Test d'acceptation : chape percée créée à la souris puis par code, exportée en STL et
   rouverte.
2. Lot 2 — mécanismes : bielle-manivelle de zéro, modèle plan 4 solides / 3 pivots /
   1 glissière, m = 1, h = 0, course du piston vérifiée.
3. Lot 3 — calcul et asservissement : schéma-bloc, RK4, Bode, marges, comparaison.
4. Lot 4 — SI-Spark qui construit, avec fournisseur côté serveur uniquement.

Je m'arrête ici et j'attends votre retour sur ce rapport avant d'ouvrir le lot 1.
