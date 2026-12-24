# ADR 0007 — Pages « bientôt » pilotées par le registre

## Contexte

Les modules annoncés avaient tous la même page générique. Ils manquaient de contenu utile et ne montraient
pas clairement ce qui pouvait déjà être utilisé.

## Décision

- `packages/lab-registry` reste la source des routes, titres, jalons et liens « meanwhile ».
- Le contenu éditorial est dans `apps/web/src/features/soon/content.ts`, chargé avec le chunk lazy
  des pages « bientôt » pour ne pas alourdir la coque.
- Chaque page distingue les objectifs futurs des fonctionnalités réellement disponibles. Elle ne simule
  aucune exécution du module à venir.

## Conséquences

- Ajouter un module à venir demande son entrée dans le registre et son contenu éditorial.
- Un test unitaire vérifie la couverture de tous les modules et la validité des destinations.
- Les routes partagent un chunk ; le budget de `/cinematique` en est représentatif et les tests e2e
  couvrent toutes les routes « bientôt ».
