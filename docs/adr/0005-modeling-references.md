# ADR 0005 — Ressources n8n et NewFlow dans Modeling Agents

## Contexte

L'utilisateur demande des sous-pages Modeling Agents liées à n8n et NewFlow. Les workflows n8n importés
appellent des services tiers et ne peuvent pas être présentés comme exécutables par KINETIX LAB. NewFlow
est sous Sustainable Use License ; son code et ses médias ne doivent pas être copiés sans autorisation
et revue de licence.

## Décision

Les deux pages sont des ressources rattachées au module canonique `/system-design/modeling-agents`, avec
des adresses imbriquées `/n8n` et `/newflow`. Elles ne créent pas de modules parallèles dans la navigation
globale.

- **n8n** : consultation des trois structures créditées, ouverture dans l'éditeur et export de leur
  structure nettoyée. Aucun appel externe et aucune exécution simulée.
- **NewFlow** : import local d'un JSON n8n compatible, avec suppression des paramètres et aperçu avant
  ouverture dans l'éditeur. L'import ne revendique pas une compatibilité complète avec NewFlow.
- L'exécution des runtimes reste hors de ce livrable et suit la issue Linear COR-140. La page NewFlow
  porte donc les badges « bientôt » et « Non vérifié ».

## Conséquences

- Les pages sont chargées à la demande pour ne pas alourdir la coque de l'éditeur.
- Les imports ne conservent ni credentials, ni paramètres, ni notes ; les erreurs d'import sont affichées.
- Les liens vers les sources et les licences restent visibles dans l'interface et dans `docs/references.md`.
- Une future intégration devra fournir un runtime serveur réel, un contrat validé et des tests de production.
