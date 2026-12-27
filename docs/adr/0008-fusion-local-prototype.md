# ADR 0008 — Prototype de connecteur Fusion 360 local

## Contexte

La demande cita Fusion360DevTools comme référence pour la modélisation 3D. Le dépôt est une collection
d'outils pour add-ins Fusion 360, pas un moteur 3D web autonome. Fusion 360 et son API `adsk` ne sont
pas disponibles dans Next.js ou dans une fonction Vercel.

## Décision

Créer un prototype d'add-in local séparé sous `services/fusion-local/`, en lecture seule et hors du
build web. Il capture le nom du document actif sur le thread principal de Fusion au démarrage, puis
l'expose via un serveur HTTP limité à `127.0.0.1`, avec jeton Bearer obligatoire. Les routes sont
`/health` et `/document`; POST est refusé. Aucun code Fusion360DevTools n'est copié et aucune
exécution de Python/JSCAD arbitraire n'est ajoutée au navigateur.

## Conséquences

- Le prototype reste non validé tant qu'il n'a pas été testé dans Fusion 360.
- Il ne fournit ni export géométrique ni moteur de génération 3D ; ces opérations exigeraient une
  nouvelle conception avec validation utilisateur et traitement sur le thread principal.
- Vercel ne déploie que KINETIX LAB. Le connecteur local ne doit pas être exposé publiquement.
- Les tests Python couvrent le transport local ; ils ne remplacent pas la validation dans Fusion 360.
