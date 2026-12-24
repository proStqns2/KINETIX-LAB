# Crédits et licences

| Élément | Source | Licence | État |
| --- | --- | --- | --- |
| `apps/web/src/media/home-background.webp` | Image fournie par Ryad Yazidi. Elle semble tirée du matériel promotionnel d'un film Marvel. | Aucune licence connue | **Droits non confirmés, fichier absent du dépôt** |
| Trois workflows dans `packages/agents-core/src/n8n/` | [awesome-n8n-templates](https://github.com/enescingoz/awesome-n8n-templates), Enes Cingoz | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Modifiés : paramètres, identifiants et notes retirés |
| Archivo, JetBrains Mono, sous-ensembles mathématique et arabe | Fontsource | OFL 1.1 | Archivo, mathématique et arabe réduits aux caractères utiles |

L'éditeur s'inspire visuellement de `newflow` (Sustainable Use License). Aucun code n'en est repris.
Le tri détaillé des autres dépôts fournis, avec leurs licences et les décisions d'import, est dans
[`docs/sources.md`](sources.md). L'intro et la marque KINETIX LAB sont du code original du projet.

## Publier le fond d'accueil

Sans l'image, l'accueil affiche une grille de points. Une fois les droits confirmés par écrit : retirez
sa ligne de `.gitignore`, ajoutez le fichier au dépôt, passez `rights` à `confirmed` dans `apps/web/src/lib/media.ts` et mettez ce tableau à jour.
Une autre image déposée sous le même nom convient aussi.
