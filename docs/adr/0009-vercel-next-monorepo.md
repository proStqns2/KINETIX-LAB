# ADR 0009 — Déployer Next.js depuis la racine du workspace

## Contexte

Vercel conserve la racine du dépôt et lit `vercel.json` à cet emplacement. Next.js, React et React DOM
sont déclarés dans `apps/web`, alors que le build Vercel démarre depuis le `package.json` racine. La
détection de framework échoue donc avec `NEXT_NO_VERSION` avant l'exécution du build.

## Décision

Déclarer les mêmes versions de `next`, `react` et `react-dom` dans les dépendances racine, et fixer
`outputDirectory` à `apps/web/.next`. Le build reste `pnpm build:vercel`, qui appelle le workspace
`@kinetix/web`; les packages partagés restent résolus par pnpm. Ces dépendances racine servent à la
détection Vercel et leurs versions doivent rester alignées avec `apps/web/package.json`.

## Conséquences

- Le Root Directory reste `.` et aucune variable d'environnement n'est modifiée.
- Le dossier de sortie est explicite pour éviter une détection relative au mauvais répertoire.
- Cette configuration doit être validée par un vrai deployment Vercel ; le build local ne suffit pas.
- L'ADR 0003 décrit l'ancien build Build Output API et est remplacé pour le déploiement actuel.
