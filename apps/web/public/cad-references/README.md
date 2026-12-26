# Références CAO — provenance et licences

Ces fichiers sont des références ciblées pour KINETIX LAB. Ils ne sont pas exécutés par le navigateur.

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

## Sécurité

Le mode OpenSCAD de KINETIX LAB utilise un parseur limité, sans `eval`, sans import de fichiers et sans exécution de code arbitraire. Les opérations non supportées sont refusées avec un message explicite.
