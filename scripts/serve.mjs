/** Sert le build Next.js en local, avec la route API Express intégrée. */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const port = Number(process.env.PORT) || 4173;
const next = fileURLToPath(new URL('../apps/web/node_modules/next/dist/bin/next', import.meta.url));
const webDir = fileURLToPath(new URL('../apps/web', import.meta.url));
const child = spawn(process.execPath, [next, 'start', '--hostname', '0.0.0.0', '--port', String(port)], {
  cwd: webDir,
  stdio: 'inherit',
  env: process.env,
});

const stop = (signal) => {
  if (!child.killed) child.kill(signal);
};
process.on('SIGINT', () => stop('SIGINT'));
process.on('SIGTERM', () => stop('SIGTERM'));
child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exitCode = code ?? 1;
});
