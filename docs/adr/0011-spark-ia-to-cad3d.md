# ADR 0011 — Liaison SI-Spark → CAO 3D : du spec IA au solide calculé

- **État** : accepté
- **Date** : 2026-12-28
- **Branche** : `arena/ff768416-kinetix-lab`

## Contexte

SI-Spark génère un schéma cinématique à partir d'une phrase, via le moteur local
d'abord et l'IA serveur en renfort (`/api/ai/spark`). Le résultat est un
`MechanismSpec` : topologie de solides et de liaisons, sans géométrie 3D.

Le labo CAO 3D (`/cad-3d`) peut afficher et exporter (STL/OBJ/glTF) des solides
calculés par le noyau manifold-3d WASM. Until now, la synchronisation
mécanisme → CAO (`cadModelFromSearch`) ne fonctionnait **que pour les
mécanismes de la bibliothèque** (`findMechanism`). Un modèle **proposé par
l'IA** ne pouvait donc ni être vu, ni être exporté en 3D : la boucle
« phrase → IA → schéma » s'arrêtait au schéma 2D.

Cela contrevenait à la règle projet R4 (« rien n'est simulé : un bouton agit,
un nombre est calculé ») et à l'objectif principal du lot IA : l'IA doit
**générer vraiment**, pas seulement produire un schéma.

## Décision

Ajouter un adapteur `cadModelFromSpec(spec: MechanismSpec): CadModel` qui
transforme un spec IA en primitives CAO 3D **réelles et calculées**, et exposer
un bouton « Générer la CAO 3D » dans l'assistant SI-Spark.

- `cadModelFromSpec` réutilise `definitionFromSpec(spec)` pour obtenir un
  `MechanismDef`, puis la scène cinématique (`def.at({}, 0)`) est traduite en
  primitives paramétriques validées par Zod — exactement comme pour un
  mécanisme de bibliothèque. Chaque solide devient une bielle/contour, chaque
  liaison un pivot. Le maillage est donc calculé par le noyau CSG, pas
  simulé.
- Le bouton, affiché uniquement quand l'IA a produit un spec valide
  (`outcome.kind === 'ai' && outcome.response.ok`), charge le modèle dans le
  store CAO (`useCad.setModel`) et navigue vers `/cad-3d`.
- La réutilisation est maximale : le builder `scene → parts` est factorisé en
  `cadModelFromState`, utilisé par `cadModelFromMechanism` (bibliothèque) **et**
  `cadModelFromSpec` (IA). Un seul code path, une seule validation.

## Alternatives évaluées

- **Générer la géométrie 3D côté serveur IA** : refuse. L'IA ne doit pas
  produire de géométrie arbitraire ; le noyau manifold-3d calcule les solides
  localement, déterministe et vérifiable. Le spec reste une donnée topologique.
- **Persister le spec dans l'URL pour `/cad-3d`** : refuse. Un spec est trop
  lourd pour une adresse ; le store CAO persisté est la source de vérité
  existante.
- **Recréer un mécanisme de bibliothèque depuis le spec** : refuse. Un spec IA
  peut décrire un mécanisme hors bibliothèque ; il doit être rendu tel quel.

## Conséquences

- La boucle IA est complète : phrase → IA → spec → **schéma 2D + solides 3D
  calculés** → export STL/OBJ/glTF.
- Aucune simulation : la géométrie est produite par le même noyau CSG que la
  CAO manuelle.
- Tests ajoutés : `cadModelFromSpec` construit un modèle valide à partir d'un
  spec IA (verbatim dans `apps/web/src/shared/cad/mechanism.test.ts`).
- Validation : tsc 0 erreur, 399 tests, lint 0 erreur, build Next.js OK,
  boundaries/budgets/secrets OK.

## Références

- `apps/web/src/shared/cad/mechanism.ts` — `cadModelFromSpec`, `cadModelFromState`
- `apps/web/src/features/spark/assistant.tsx` — bouton « Générer la CAO 3D »
- `packages/spark-core/src/spec-model.ts` — `definitionFromSpec`
