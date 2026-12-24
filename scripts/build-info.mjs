import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const root = new URL('..', import.meta.url);
const git = (...args) => {
  try {
    return execFileSync('git', args, {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null; // Archive sans dépôt Git : le SHA sera « inconnu », jamais inventé.
  }
};

/** Identité du build, injectée à l'identique dans le site et dans l'API. */
export function buildInfo(env = process.env) {
  const pkg = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));
  const sha = env.VERCEL_GIT_COMMIT_SHA || git('rev-parse', 'HEAD') || 'inconnu';
  return {
    name: pkg.name,
    version: pkg.version,
    sha,
    shortSha: sha.slice(0, 7),
    branch: env.VERCEL_GIT_COMMIT_REF || git('rev-parse', '--abbrev-ref', 'HEAD'),
    builtAt: new Date().toISOString(),
  };
}
