/** Frontières d'architecture : jetons ← ui ← fonctionnalités, sans cycle ni raccourci. */
module.exports = {
  forbidden: [
    { name: 'pas-de-cycle', severity: 'error', from: {}, to: { circular: true } },
    {
      name: 'domaine-pur',
      comment: 'Le calcul ne dépend ni de React, ni du navigateur, ni de l’interface.',
      severity: 'error',
      from: { path: '^packages/(domain-kinematics|spark-core|agents-core)/src' },
      to: { path: '(^packages/(ui|viz|tokens)|^apps|^services|node_modules/(react|react-dom)/)' },
    },
    {
      name: 'jetons-a-la-base',
      severity: 'error',
      from: { path: '^packages/tokens/src' },
      to: { path: '^(packages/(?!tokens)|apps|services)' },
    },
    {
      name: 'ui-sans-metier',
      severity: 'error',
      from: { path: '^packages/ui/src' },
      to: { path: '^(packages/(?!ui|tokens)|apps|services)' },
    },
    {
      name: 'fonctionnalites-isolees',
      comment: 'Le code partagé entre deux pages va dans apps/web/src/shared.',
      severity: 'error',
      from: { path: '^apps/web/src/features/([^/]+)/' },
      to: { path: '^apps/web/src/features/', pathNot: '^apps/web/src/features/$1/' },
    },
    {
      name: 'partage-sans-page',
      severity: 'error',
      from: { path: '^apps/web/src/(shared|lib|store)/' },
      to: { path: '^apps/web/src/(features|app)/' },
    },
    {
      name: 'site-sans-serveur',
      comment: 'Seule la route API Next.js fait le pont vers Express ; les composants restent isolés.',
      severity: 'error',
      from: { path: '^(apps/web/src/(?!pages/api/)|packages)' },
      to: { path: '^services' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '(/dist/|/tests/)' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: { exportsFields: ['exports'], conditionNames: ['import', 'types', 'default'] },
  },
};
