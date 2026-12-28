# 0010. Labs RDM et Thermique : deux nouveaux moteurs de calcul local

**Décision.** Ajouter deux laboratoires calculants à part entière : `RDM Lab` (poutres Euler-Bernoulli) et
`Thermal Lab` (conduction stationnaire multicouche). Les deux reposent sur des moteurs purs dans
`@kinetix/science-core` — `rdm.ts` et `thermal.ts` — sans appel réseau, sans résultat en dur, sans
simulation factice. Chaque paramètre recalcule la grandeur.

**Raison.** Le projet impose que « un bouton agit, un nombre est calculé ». RDM et Thermique sont deux
disciplines absentes du catalogue ; ajouter des moteurs déterministes les rattache au même principe que
Circuit Lab et SimLab, sans dupliquer les moteurs existants.

**Détails.**
- `rdm.ts` : sections rectangulaire, circulaire, tubulaire, en I ; appuis console et appuyée ; charges
  concentrée et répartie. Calcule `I`, `Mmax`, `σmax = Mmax·c/I`, `vmax` et la sécurité élastique.
- `thermal.ts` : résistances de film `1/hᵢ`, `1/hₑ` et couches `e/λ` ; `Rt`, `U = 1/Rt`, flux `Φ = S·ΔT/Rt`,
  températures surfaciques et chutes par couche.
- Les schémas sont validés par Zod (`BeamSpecSchema`, `ThermalSpecSchema`) ; une section invalide fait
  échouer le calcul avec un message explicite, sans faux résultat.
- Les TP05 et TP06 s'appuient sur ces moteurs : la valeur théorique est calculée par le modèle.
- Les deux routes sont lazy-loadées (`ssr: false`) comme les autres ateliers, hors budget initial.

**Limite.** Modèles linéaires et petites déformations (Euler-Bernoulli). Pas d'effort transversal, de
fiabilité plastique ni de phénomènes transitoires ; ce qui n'est pas calculé reste en dehors du labo.
