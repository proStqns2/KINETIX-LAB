# Audit des sources fournies

Audit du 23 décembre 2026. Les métadonnées GitHub, les README, les licences et une extraction sélective
de fichiers ciblés ont été consultés ; aucun code tiers n'a été exécuté pour cette analyse. Le dépôt
KINETIX LAB ne contient pas de copie en bloc des dépôts ci-dessous. Le détail des fichiers et décisions
est dans [references.md](references.md).

| Source | Licence vérifiée | Décision pour KINETIX LAB |
| --- | --- | --- |
| [cursor/cursor](https://github.com/cursor/cursor) | Aucune licence détectée dans les métadonnées ou le README | **Non repris.** Une licence claire est nécessaire avant toute extraction. |
| [voideditor/void](https://github.com/voideditor/void) | MIT | Référence pour les IDE et agents uniquement ; aucun fichier importé, le besoin ne justifie pas une dépendance supplémentaire. |
| [godotengine/godot](https://github.com/godotengine/godot) | MIT | Non importé : moteur natif, incompatible avec le socle React/SVG du navigateur. |
| [QwenLM/qwen-code](https://github.com/QwenLM/qwen-code) | Apache-2.0 | Non importé : harness d'agent, pas un solveur cinématique ni une analyse d'image clé en main. |
| [QwenLM/Qwen](https://github.com/QwenLM/Qwen) | Apache-2.0 | Non importé : dépôt de modèle, pas du code d'interface réutilisable pour cette page. |
| [mnfst/awesome-free-llm-apis](https://github.com/mnfst/awesome-free-llm-apis) | CC0-1.0 | Liste de référence seulement. Aucun compte, aucune clé et aucune promesse de tokens infinis ne sont utilisés. |
| [xai-org/grok-1](https://github.com/xai-org/grok-1) | Apache-2.0 | Non importé : poids de modèle, pas une composante web légère. |
| [xai-org/grok-build](https://github.com/xai-org/grok-build) | Apache-2.0 | Non importé : CLI Rust, pas un composant du navigateur. |
| [Alishahryar1/free-claude-code](https://github.com/Alishahryar1/free-claude-code) | AGPL-3.0-only | **Non importé.** Copyleft et routage vers des providers/tokens tiers : aucune extraction sans revue juridique et technique explicite. |
| [enescingoz/awesome-n8n-templates](https://github.com/enescingoz/awesome-n8n-templates) | CC BY 4.0 | Trois workflows déjà importés avec attribution ; paramètres, identifiants et notes retirés. Voir `docs/credits.md`. |
| [TocharianOU/newflow](https://github.com/TocharianOU/newflow) | Sustainable Use License | Inspiration visuelle seulement, aucun code repris. Une utilisation commerciale ou une distribution du code exige une autorisation écrite ou un autre choix. |
| [openscad/openscad](https://github.com/openscad/openscad) | GPL-2.0 pour le code ; exemples CC0 | Exemple `examples/Basics/CSG.scad` et licence CC0 conservés comme références ; le parser KINETIX LAB est original et limité à un sous-ensemble sûr. |
| [build123d/build123d](https://github.com/build123d/build123d) | Apache-2.0 avec NOTICE | Exemple `boxes_on_faces_algebra.py`, licence et NOTICE conservés comme références ; aucun runtime Python n’est exécuté. |
| [blender/blender](https://github.com/blender/blender) | GNU GPL | Aucun code source copié. Le viewport utilise Three.js et des matériaux PBR/vues caméra originaux, sans revendiquer Blender. |
| [rcolyer/threads-scad](https://github.com/rcolyer/threads-scad), via [libraries OpenSCAD](https://openscad.org/libraries.html) | CC0 1.0 | `threads.scad` v2.2.0 et licence conservés ; preset visuel original seulement, sans exécution du script complet. |

## Ce qui est réellement intégré

- Le moteur local de cinématique, les contrats Zod, le graphe SVG et les exports SVG/PNG/TikZ sont du code KINETIX LAB.
- L'import d'image et l'appel multimodal sont du code KINETIX LAB ; ils sont testés avec un fournisseur simulé,
  pas avec la clé collée dans la conversation.
- Les classes d'équivalence sont maintenant explicites avec `classId` ; les assemblages internes sont exclus du calcul.
- L'intro plein écran et la méthode d'analyse sont des composants KINETIX LAB. Le fond de l'intro,
  celui des pages Agents et Modélisation par agents sont des images fournies pour ce chantier, optimisées
  en WebP et accompagnées d'un voile de lisibilité ; voir `docs/credits.md`.
- Les trois workflows n8n existants restent en lecture seule et ne s'exécutent pas comme des services tiers.
- Les pages `/system-design/modeling-agents/n8n` et `/newflow` offrent la consultation, l'ouverture dans
  l'éditeur et l'import local d'une structure compatible, sans appel à un runtime externe.

- `/ide-3d` accepte un sous-ensemble sûr d’OpenSCAD en plus du JSON ; `/cad-3d` expose des matériaux PBR
  et des vues caméra/ambiances originalement implémentés avec Three.js. Les références et licences sont dans
  `apps/web/public/cad-references/`.

## Limites à ne pas masquer

- Aucun dépôt fourni ne réalise à lui seul « image → schéma cinématique validé » dans KINETIX LAB.
- L'analyse automatique d'image passe par le endpoint multimodal `/api/ai/spark/image` et le fournisseur
  configuré côté serveur. Elle nécessite une clé valide et un modèle capable de lire l'image. La proposition
  est validée par le contrat Zod puis recalculée localement ; une relecture humaine reste obligatoire.
  Sans configuration, SI-Spark affiche explicitement que l'IA n'est pas configurée et n'invente aucun schéma.
- L'exécution des runtimes n8n et NewFlow n'est pas implémentée : suivi [COR-140](https://linear.app/core-projects/issue/COR-140/integrer-les-runtimes-n8n-et-newflow).
  La page NewFlow est donc marquée « bientôt » et « Non vérifié ».
- Une liste d'API gratuites ne donne pas le droit d'utiliser les comptes ou les tokens d'autrui.
- Une clé collée dans une conversation ne doit jamais être copiée dans le code, les journaux, les captures ou les variables du client.

## Logo

Le PNG fourni dans la conversation a été nettoyé puis vectorisé en `apps/web/public/brand/logo.svg` ;
le favicon utilise le même dessin. L'utilisateur a explicitement demandé son intégration. L'asset est
réutilisé dans le header, l'intro et le favicon, sans affirmer de licence tierce. Le PNG source reste hors
du dépôt.
