import { getRequestListener } from '@hono/node-server';
import { app } from './local';

/** Écouteur Node unique : fonction Vercel en production, `scripts/serve.mjs` en local. */
export default getRequestListener(app.fetch);
