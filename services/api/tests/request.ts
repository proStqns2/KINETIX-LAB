import { createServer } from 'node:http';
import type { Express } from 'express';

/** Exécute une vraie requête HTTP Express tout en conservant l'API Fetch utilisée par les tests. */
export async function request(app: Express, path: string, init: RequestInit = {}): Promise<Response> {
  const server = createServer(app);
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  try {
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Port de test indisponible.');
    const headers = new Headers(init.headers);
    if (!headers.has('content-type')) headers.set('content-type', 'application/json');
    headers.set('connection', 'close');
    const response = await fetch(`http://127.0.0.1:${address.port}${path}`, { ...init, headers });
    const body = await response.arrayBuffer();
    return new Response(body, { status: response.status, headers: response.headers });
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    server.closeAllConnections();
  }
}
