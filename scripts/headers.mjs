/** En-têtes de sécurité, communs à Vercel et au serveur local. */
const csp = (nonce) => [
  "default-src 'self'",
  // Rapier compile son WebAssembly embarqué ; aucun eval JavaScript n’est autorisé.
  `script-src 'self' 'wasm-unsafe-eval'${nonce ? ` 'nonce-${nonce}'` : ''}`,
  "worker-src 'self' blob:",
  // React pose des styles en attribut (positions, couleurs des solides).
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
];

/** @param {{ framable?: boolean, nonce?: string }} [options] */
export const securityHeaders = ({ framable = false, nonce } = {}) => ({
  'Content-Security-Policy': [...csp(nonce), ...(framable ? [] : ["frame-ancestors 'none'"])].join('; '),
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Strict-Transport-Security': 'max-age=63072000',
});

export const IMMUTABLE = 'public, max-age=31536000, immutable';
export const REVALIDATE = 'public, max-age=0, must-revalidate';
