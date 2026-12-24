/** Cherche des secrets dans les fichiers suivis et dans le build. N'affiche jamais la valeur trouvée. */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';

const PATTERNS = {
  'clé Google': /AIza[0-9A-Za-z_-]{35}/,
  'clé OpenAI ou compatible': /\bsk-[A-Za-z0-9_-]{20,}/,
  'jeton GitHub': /\b(gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{60,})/,
  'clé AWS': /\bAKIA[0-9A-Z]{16}\b/,
  'clé privée': /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  'jeton Slack': /\bxox[abprs]-[A-Za-z0-9-]{10,}/,
};
const list = (...args) =>
  execFileSync(args[0], args.slice(1), { encoding: 'utf8' }).split('\n').filter(Boolean);
const tracked = list('git', 'ls-files', '--cached', '--others', '--exclude-standard');
const built = existsSync('apps/web/dist') ? list('find', 'apps/web/dist', '-type', 'f') : [];

let found = 0;
for (const file of [...tracked, ...built]) {
  if (!existsSync(file) || statSync(file).size > 5_000_000 || /\.(webp|woff2|png|jpg)$/.test(file)) continue;
  const lines = readFileSync(file, 'utf8').split('\n');
  for (const [name, pattern] of Object.entries(PATTERNS))
    lines.forEach((line, i) => {
      if (!pattern.test(line)) return;
      found += 1;
      console.error(`${file}:${i + 1} : ${name}`);
    });
}
const client = built
  .filter((f) => f.endsWith('.js'))
  .filter((f) => readFileSync(f, 'utf8').includes('GEMINI_API_KEY'));
for (const file of client) {
  found += 1;
  console.error(`${file} : le code du navigateur cite une variable serveur`);
}
console.log(`${tracked.length + built.length} fichiers lus, ${found} secret trouvé.`);
if (found) process.exit(1);
