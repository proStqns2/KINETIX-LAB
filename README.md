# KINETIX LAB

Décrivez un mécanisme en français, obtenez son schéma cinématique, sa mobilité m et son hyperstatisme h.
Le calcul se fait dans le navigateur, sans compte ni clé d'API. SI-Spark possède une intro plein écran
et une méthode d'analyse qui montre les classes d'équivalence et les contacts calculés. L'analyse
automatique d'une image n'est pas encore disponible. Modeling Agents propose aussi des ressources n8n
en lecture seule et un import local de structures compatibles, sans exécution de services tiers.

## Démarrer

Node 22 et pnpm 10.

```sh
pnpm install
pnpm dev                        # http://localhost:5173
pnpm check                      # tout, sauf les tests de navigateur
pnpm build && pnpm test:e2e     # tests sur le build de production
```

Sans Chromium installé : `pnpm exec playwright install chromium`, ou `CHROMIUM_PATH` vers un binaire existant.

## Déployer sur Vercel

Importez le dépôt avec `.` comme Root Directory. `vercel.json` fournit les commandes. Variables facultatives :
`.env.example`. `/api/version` et le pied de page affichent le commit déployé.

## Aller plus loin

[Règles de travail](AGENTS.md) · [Plan](docs/MASTER_PLAN.md) · [Décisions](docs/adr) ·
[Sources et licences](docs/sources.md) · [Audit des références](docs/references.md) · [Crédits](docs/credits.md)
