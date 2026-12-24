# ADR 0004 — Classes d'équivalence avant le calcul

## Contexte

La méthode demandée distingue les pièces physiques des classes d'équivalence cinématique. Dans la
bibliothèque initiale, chaque `Body` était déjà une classe : cette convention ne permettait pas de
décrire deux pièces assemblées sans mouvement relatif.

## Décision

- `Body.classId` est facultatif. Sans lui, le solide forme sa propre classe, ce qui conserve tous les
  mécanismes de référence.
- `equivalenceClasses` regroupe les pièces et impose une seule classe de bâti.
- `normalizeMechanism` transforme les liaisons en liaisons entre classes et écarte les assemblages
  internes. `analyzeMobility` et `findIsostatic` calculent sur ce modèle normalisé.
- Le contrat `MechanismSpec` accepte `classId` pour un futur fournisseur IA. Il ne fournit jamais de
  SVG ou de HTML ; le solveur recalcule m et h.
- Le schéma conserve les pièces physiques et leur couleur par classe. Le graphe des liaisons utilise
  les classes normalisées. L'export TikZ suit la même convention de couleur.

## Conséquences

`S` compte les classes et `L` les contacts entre classes, pas les pièces ni les assemblages internes.
Les modèles existants ne changent pas de résultat. Un modèle avec deux classes de bâti est refusé au
lieu d'être corrigé silencieusement.

## Alternatives non retenues

- Deviner les classes depuis une image : non implémenté et non vérifiable sans fournisseur réel ;
  suivi dans [COR-139](https://linear.app/core-projects/issue/COR-139/analyser-une-image-de-mecanisme-dans-si-spark).
- Copier un solveur d'un dépôt tiers : non nécessaire et risque de licence/dépendance disproportionné.

## Vérification

Les tests unitaires couvrent le regroupement d'une pièce fixe, l'exclusion de son assemblage interne et
le refus de deux classes de bâti. Les 10 mécanismes de référence conservent leurs valeurs S/L/m/h.
