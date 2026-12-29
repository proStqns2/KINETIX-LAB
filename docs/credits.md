# Crédits et licences

| Élément | Source | Licence | État |
| --- | --- | --- | --- |
| `apps/web/public/media/fond-1.webp` | Image fournie dans la demande de refonte (`fond_1.jpg`) | Fichier fourni pour ce chantier ; aucune licence tierce revendiquée | Fond plein écran de l’accueil |
| `apps/web/public/media/fond-2.webp` | Image fournie dans la demande de refonte (`fond_2.jpg`) | Fichier fourni pour ce chantier ; aucune licence tierce revendiquée | Fond plein écran des Agents IA et introduction SI-Spark |
| `apps/web/public/media/fond-3.webp` | Image fournie dans la demande de refonte (`fond_3.jpg`) | Fichier fourni pour ce chantier ; aucune licence tierce revendiquée | Fond de Work & Build, Simulations et Modélisation par agents |
| `apps/web/src/media/home-background.webp` | Ancien asset fourni par Ryad Yazidi, distinct de l’asset `fond_1.jpg` de la refonte | Aucune licence connue | **Droits non confirmés : fichier ignoré par Git et non importé dans le build** |
| `apps/web/src/media/spark-intro.webp`, `agents-background.webp`, `workflow-background.webp` | Assets sources conservés pour la traçabilité des fournitures | Fichiers fournis pour des chantiers antérieurs | Les versions publiques utilisées par le build sont `public/media/fond-2.webp` et `fond-3.webp` |
| `apps/web/public/brand/logo.svg`, `apps/web/public/favicon.svg` | Logo fourni dans la conversation (`Capture d'écran 2026-11-29 141636.png`), vectorisé pour ce chantier | Fichier fourni pour ce chantier ; aucune licence tierce revendiquée | Intégré au header, à l’intro et au favicon, avec une couleur héritée du thème |
| `apps/web/src/media/spark-intro.webp` | Première image affichée dans la demande, fournie comme `fond_2.jpg` | Fichier fourni pour ce chantier | Utilisée comme fond de l’intro plein écran SI-Spark, avec voile de lisibilité |
| `apps/web/src/media/agents-background.webp` | Deuxième image affichée dans la demande, fournie comme `fond_3.jpg` | Fichier fourni pour ce chantier | Fond décoratif de la page Agents |
| `apps/web/src/media/workflow-background.webp` | Troisième image affichée dans la demande, fournie comme `fond_1.jpg` | Fichier fourni pour ce chantier | Fond décoratif de Modélisation par agents |
| Trois workflows dans `packages/agents-core/src/n8n/` | [awesome-n8n-templates](https://github.com/enescingoz/awesome-n8n-templates), Enes Cingoz | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) pour le dépôt ; licences des templates d’origine à revérifier | Structures adaptées : paramètres, identifiants et notes retirés |
| `apps/web/public/cad-references/openscad-csg.scad` et `openscad-CC0.txt` | [OpenSCAD examples/Basics/CSG.scad](https://github.com/openscad/openscad/blob/master/examples/Basics/CSG.scad) | CC0 1.0 pour les exemples | Référence conservée avec licence ; le parser KINETIX LAB est original et ne simule pas les booléens CSG. |
| `apps/web/public/cad-references/build123d-*` | [build123d examples/boxes_on_faces_algebra.py](https://github.com/build123d/build123d/blob/main/examples/boxes_on_faces_algebra.py) | Apache-2.0 avec NOTICE | Référence paramétrique conservée avec licence et NOTICE ; aucun runtime Python exécuté. |
| `apps/web/public/cad-references/blender-COPYING.txt` | [Blender](https://github.com/blender/blender) | GNU GPL | Licence seule conservée ; aucune source Blender copiée. Le viewport utilise Three.js et du code original. |
| `apps/web/public/cad-references/threads-scad.scad` et `threads-scad-LICENSE.txt` | [rcolyer/threads-scad v2.2.0](https://github.com/rcolyer/threads-scad), référencé depuis [OpenSCAD libraries](https://openscad.org/libraries.html) | CC0 1.0 | Source et licence conservées. Le preset `threads-scad-rod` est une adaptation visuelle originale, pas une exécution du fichier complet ni une validation d’usinage. |
| `apps/web/src/shared/cad/presets.ts` | Adaptations originales inspirées de l’exemple build123d Apache-2.0 et du pas métrique threads-scad CC0 ; bâti original | Apache-2.0 pour l’inspiration build123d ; CC0 pour l’inspiration threads-scad | Trois presets exécutables par le parser KINETIX LAB ; aucune opération CSG, boucle ou fonction OpenSCAD simulée. |
| `apps/web/public/Open-CAD.html`, `apps/web/public/cad/` | [@jscad/web 2.6.13](https://www.npmjs.com/package/@jscad/web), projet OpenJSCAD (Rene K. Mueller et contributeurs) | MIT (`apps/web/public/cad/LICENSE-jscad.txt`) ; polices Open Sans, SIL OFL 1.1 (`cad/fonts/LICENSE.txt`) | Bundle compilé et CSS fournis par le paquet npm, reconstruits sans modification ; la page `Open-CAD.html` remplace l'ancienne copie cassée (scripts `_files` absents, extension Chrome). |
| Archivo, JetBrains Mono, sous-ensembles mathématique et arabe | Fontsource | OFL 1.1 | Archivo, mathématique et arabe réduits aux caractères utiles |

L'éditeur s'inspire visuellement de `newflow` (Sustainable Use License). Aucun code ni média newflow
n'est repris. La page NewFlow n'accepte que des structures JSON n8n compatibles et les supprime de leurs
paramètres ; elle ne prétend pas exécuter NewFlow. Le tri détaillé des autres dépôts fournis, avec leurs
licences et les décisions d'import, est dans [`docs/sources.md`](sources.md) et
[`docs/references.md`](references.md). L'intro et l'intégration de la marque sont du code original du projet ;
le dessin du logo provient de l'asset fourni par l'utilisateur.

## Asset d’accueil historique

L’ancien `src/media/home-background.webp` reste exclu : ses droits ne sont pas confirmés. L’accueil utilise
uniquement `public/media/fond-1.webp`, fourni explicitement pour la refonte en cours. Ne pas substituer
l’ancien fichier sans validation écrite.
