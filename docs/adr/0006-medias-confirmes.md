# ADR 0006 — Publication des médias avec droits confirmés

## Contexte

Le fichier `home-background.webp` est présent uniquement dans le sandbox et ignoré par Git. Son statut
« droits non confirmés » ne doit pas être contourné par un import glob : Vite le rendreait dans le build
local, alors qu'il serait absent d'un clone Vercel.

## Décision

Le manifeste `apps/web/src/lib/media.ts` n'importe aucun média tant qu'aucun droit n'est confirmé.
`mediaUrl` retourne `null` pour `rights: 'unconfirmed'`, donc l'accueil utilise sa grille de points.
Le fichier source n'est ni supprimé ni déplacé.

## Conséquences

- Le build local et le build Vercel ont le même contenu et la même priorité LCP.
- Après autorisation écrite, il faut retirer l'ignore, ajouter le fichier et son import `?url`, passer le
  statut à `confirmed`, puis mettre à jour `docs/credits.md`.
- Aucun média tiers ne peut être publié sans cette validation et sa licence dans `docs/credits.md`.
