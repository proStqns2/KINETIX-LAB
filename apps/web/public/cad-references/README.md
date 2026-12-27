# Références CAO — provenance et licences

Ces fichiers sont des références ciblées pour KINETIX LAB. Les exemples OpenSCAD, Python et Blender
originaux restent des références : seuls les presets originaux de `shared/cad/presets.ts` sont exécutés
par le parser sûr KINETIX LAB, sans runtime Python, OpenSCAD complet ou Blender.

## OpenSCAD

- Source : https://github.com/openscad/openscad/blob/master/examples/Basics/CSG.scad
- Fichier local : `openscad-csg.scad`
- Licence des exemples : [CC0 1.0](openscad-CC0.txt)
- Usage : référence pour le sous-ensemble OpenSCAD de `/ide-3d`. L’implémentation KINETIX LAB est originale et ne simule pas `difference`, `intersection` ou `hull`.

## build123d

- Source : https://github.com/build123d/build123d/blob/main/examples/boxes_on_faces_algebra.py
- Fichier local : `build123d-boxes-on-faces-algebra.py`
- Licence : [Apache License 2.0](build123d-LICENSE.txt), avec le [NOTICE](build123d-NOTICE.txt)
- Usage : référence paramétrique uniquement. KINETIX LAB n’exécute pas Python et ne prétend pas fournir un runtime build123d.

## Blender

- Source : https://github.com/blender/blender
- Licence : [GNU GPL](blender-COPYING.txt)
- Usage : aucune source Blender n’est copiée. Le viewport KINETIX LAB utilise Three.js et des matériaux PBR/vues caméra originaux, inspirés des concepts de rendu temps réel.

## Bibliothèque OpenSCAD

- Fichier local : `threads-scad.scad` (v2.2.0), licence [CC0 1.0](threads-scad-LICENSE.txt).
- Source : https://github.com/rcolyer/threads-scad/blob/master/threads.scad
- Usage : référence extraite de `https://openscad.org/libraries.html`. Le preset `threads-scad-rod`
  est une adaptation visuelle originale, pas l'exécution de ce fichier complet. Il ne valide pas les
  tolérances d'usinage. Le parser KINETIX LAB ne prend pas en charge les modules, boucles ou fonctions
  nécessaires à `threads.scad`.
- Autres bibliothèques auditées mais non copiées : BOSL2 (BSD-2-Clause), Round Anything, YAPP_Box et
  Pathbuilder (MIT). Leurs licences et dépendances doivent être vérifiées avant toute extraction.

## Sécurité

Le mode OpenSCAD de KINETIX LAB utilise un parseur limité, sans `eval`, sans import de fichiers et sans exécution de code arbitraire. Les opérations non supportées sont refusées avec un message explicite.
