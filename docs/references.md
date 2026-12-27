# Audit sélectif des dépôts de référence

Cet audit complémentaire a consulté les arborescences GitHub et quelques fichiers ciblés. Pour l'audit initial,
les fichiers extraits sont conservés hors de KINETIX LAB, dans `/tmp/kinetix-reference-audit/extracted`, avec leur
manifeste de provenance ; aucun de ces fichiers n'est copié dans le dépôt, aucun script tiers n'est exécuté
et aucune instruction d'un README n'est suivie. Les références CAO OpenSCAD/build123d/Blender ajoutées ultérieurement
sont explicitement listées dans la section dédiée ci-dessous et dans `apps/web/public/cad-references/`.

| Source | Extraction ciblée | Constat | Décision pour KINETIX LAB |
| --- | --- | --- | --- |
| [cursor/cursor](https://github.com/cursor/cursor) | Arborescence HEAD : 3 fichiers, README et SECURITY | Le dépôt courant ne contient pas l'arborescence source attendue ; aucune licence racine détectée. | **Non repris.** Aucun code ou média. |
| [voideditor/void](https://github.com/voideditor/void) | `apps/desktop/src/main/agent/promptContext.ts`, `stream.ts`, `apps/desktop/src/renderer/AgentThreadView.tsx` | MIT. Le code sépare le contexte, utilise `AbortSignal`, prévoit un repli pour les médias refusés et une vue de thread en lecture seule. | Principes seulement, pas de dépendance à l'IDE ni de copie de composant. Le socle KINETIX utilise déjà le délai et le moteur local. |
| [godotengine/godot](https://github.com/godotengine/godot) | `core/math/transform_2d.cpp`, `transform_3d.cpp` | MIT. Implémentations C++ natives des transformations, avec des conventions de moteur propres à Godot. | **Non repris** dans le navigateur : le moteur local TypeScript/SVG reste le seul solveur. |
| [QwenLM/qwen-code](https://github.com/QwenLM/qwen-code) | `packages/acp-bridge/src/replay/prompt-ledger.ts` | Apache-2.0. Le journal de prompts conserve des identifiants et états, mais pas le contenu des prompts. | Le principe de minimisation est déjà respecté par `TELEMETRY` ; aucune extraction de code. |
| [QwenLM/Qwen](https://github.com/QwenLM/Qwen) | `examples/react_demo.py`, `openai_api.py` | Dépôt de modèle et exemples Python ; les licences du modèle et du code doivent être distinguées. | **Non repris** : pas de composant web ou de solveur cinématique réutilisable. |
| [mnfst/awesome-free-llm-apis](https://github.com/mnfst/awesome-free-llm-apis) | `data.json` | CC0-1.0. Liste de providers, sans autorisation d'utiliser des comptes ou des clés tierces. | Référence documentaire seulement ; aucun appel et aucune promesse de gratuité. |
| [xai-org/grok-1](https://github.com/xai-org/grok-1) | `model.py`, `runners.py` | Apache-2.0. Code JAX pour un modèle de grande taille, pas une interface web. | **Non repris** : poids et dépendance GPU incompatibles avec le budget navigateur. |
| [xai-org/grok-build](https://github.com/xai-org/grok-build) | `message.rs`, `normalize.rs`, `debug_redact.rs` dans `crates/` | Apache-2.0. Normalisation ACP et masquage de champs pour la journalisation. | Principes de robustesse seulement ; aucun code Rust repris. |
| [enescingoz/awesome-n8n-templates](https://github.com/enescingoz/awesome-n8n-templates) | `OpenAI_and_LLMs/Ollama_Basic_Workflow.json`, `devops/n8n-failed-execution-doctor.json` | Licence du dépôt CC BY 4.0, mais le README rappelle que les templates ont des auteurs distincts. | Aucune nouvelle template importée. Les trois structures créditées restent en lecture seule ; les paramètres sont supprimés. |
| [TocharianOU/newflow](https://github.com/TocharianOU/newflow) | Arborescence et README/LICENCE uniquement | Sustainable Use License restrictive ; le code et les images restent soumis à des conditions d'usage. | **Aucun code ou média copié.** Seule l'import local d'un JSON n8n compatible est offert, sans exécution. Suivi COR-140. |
| [Alishahryar1/free-claude-code](https://github.com/Alishahryar1/free-claude-code) | README et LICENCE uniquement | AGPL-3.0-only ; routage vers des providers et harnesses tiers. Les affirmations de tokens gratuits ne sont pas vérifiées. | **Non importé.** Aucune extraction sans revue juridique et technique explicite. |

## CAD — OpenSCAD, build123d et Blender

Les fichiers ciblés sont conservés dans `apps/web/public/cad-references/` avec leurs licences et un manifeste lisible.
L’exemple OpenSCAD `CSG.scad` est CC0 ; l’exemple build123d est Apache-2.0 avec NOTICE. Ils sont fournis comme références,
pas comme runtimes exécutables. Blender est GPL : aucune source Blender n’est copiée. Le parser OpenSCAD et les matériaux
PBR du viewport sont des implémentations KINETIX LAB originales, avec refus explicite des opérations CSG non supportées.

La bibliothèque OpenSCAD `threads-scad` v2.2.0 est extraite avec sa licence CC0 dans
`apps/web/public/cad-references/threads-scad.scad`. Elle inspire le preset visuel `threads-scad-rod`,
mais son implémentation complète (modules, boucles et fonctions) n’est pas exécutée. Le preset
`build123d-faces` est une adaptation géométrique originale de l’exemple Apache-2.0, pas une exécution
Python. Le preset `engineering-bracket` est original. Les trois presets sont listés dans
`apps/web/src/shared/cad/presets.ts` avec leurs notices et exécutés par le parser sûr.

## Principes conservés, sans copie

- Le délai `AbortSignal.timeout(5000)` et le retour au moteur local sont déjà en place.
- `TELEMETRY` ne contient ni prompt ni réponse brute ; il conserve les métadonnées d'appel.
- Les workflows importés sont des services tiers en lecture seule et leurs paramètres ne sont pas repris.
- Aucune source ne fournit une implémentation clé en main de « image → schéma cinématique validé ».
  KINETIX LAB implémente désormais cet appel avec son fournisseur serveur configuré, mais le modèle reste
  validé et recalculé localement ; aucun résultat d'image n'est accepté sans cette vérification.

Voir [Sources et licences](sources.md), [Crédits](credits.md) et les issues Linear COR-139/COR-140.
