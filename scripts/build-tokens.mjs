/** Génère packages/tokens/src/generated.css depuis tokens.json (Tailwind v4 `@theme`). */
import { readFileSync, writeFileSync } from 'node:fs';

const t = JSON.parse(readFileSync('packages/tokens/tokens.json', 'utf8'));
const entries = (o) => Object.entries(o).filter(([k]) => !k.startsWith('$'));
const css = (v) => (Array.isArray(v) ? v.map((f) => (/\s/.test(f) ? `"${f}"` : f)).join(', ') : v);

const theme = [
  ...entries(t.font).map(([k, v]) => `  --font-${k}: ${css(v.$value)};`),
  ...entries(t.radius).map(([k, v]) => `  --radius-${k}: ${v.$value};`),
  ...entries(t.theme.studio).map(([k]) => `  --color-${k}: var(--k-${k});`),
].join('\n');
const layer = entries(t.z)
  .map(([k, v]) => `@utility z-${k} {\n  z-index: ${v.$value};\n}`)
  .join('\n');
const palette = (name) =>
  entries(t.theme[name])
    .map(([k, v]) => `  --k-${k}: ${v.$value.toLowerCase()};`)
    .join('\n');

writeFileSync(
  'packages/tokens/src/generated.css',
  `/* Fichier généré par scripts/build-tokens.mjs. Ne pas modifier à la main. */
@theme static {
  --color-*: initial;
  --color-transparent: transparent;
  --color-current: currentColor;
${theme}
}

:root,
[data-theme="studio"] {
  color-scheme: dark;
${palette('studio')}
}

[data-theme="cathedrale"] {
  color-scheme: light;
${palette('cathedrale')}
}

${layer}
`,
);
console.log('Jetons générés.');
