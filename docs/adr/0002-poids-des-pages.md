# 0002. Tenir 170 Ko de JavaScript

**Décision.** Contrats en `zod/mini`, menu « À venir » en `NavigationMenu`, menu mobile, palette et canevas
React Flow chargés à la demande.

**Mesures** (gzip niveau 9, `pnpm check:budgets`) :

| Page | Avant | Après | Budget |
| --- | --- | --- | --- |
| `/` | 191,3 Ko | 152 Ko | 170 Ko |
| `/spark` | 197,8 Ko | 160 Ko | 170 Ko |
| `/agents` | 204,9 Ko | 167 Ko | 250 Ko |
| Éditeur, coque | 290,8 Ko | 177 Ko | 250 Ko |

Le canevas ajoute environ 87 Ko après l'affichage de la coque. `zod/mini` est la même version de Zod, dont
l'écriture permet d'élaguer le code inutilisé.
