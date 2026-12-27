import { fileURLToPath } from 'node:url';
import { buildInfo } from '../../scripts/build-info.mjs';
import { securityHeaders } from '../../scripts/headers.mjs';

const src = fileURLToPath(new URL('./src', import.meta.url));

/** Next.js Pages Router ; les paquets workspace sont compilés par Next, pas par Vite. */
export default {
  reactStrictMode: false,
  poweredByHeader: false,
  transpilePackages: [
    '@kinetix/agents-core',
    '@kinetix/api',
    '@kinetix/domain-kinematics',
    '@kinetix/lab-registry',
    '@kinetix/modeling-core',
    '@kinetix/spark-core',
    '@kinetix/science-core',
    '@kinetix/tokens',
    '@kinetix/ui',
    '@kinetix/viz',
  ],
  webpack(config, { webpack, isServer }) {
    config.resolve.alias['@'] = src;
    // Le noyau CSG (manifold-3d) importe « node:module » uniquement sur la branche Node ;
    // côté navigateur le WASM est chargé depuis public/manifold.wasm.
    if (!isServer) {
      config.resolve.alias['node:module'] = false;
      config.plugins.push(new webpack.IgnorePlugin({ resourceRegExp: /^node:module$/ }));
    }
    config.plugins.push(new webpack.DefinePlugin({ __BUILD_INFO__: JSON.stringify(buildInfo()) }));
    return config;
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: Object.entries(securityHeaders()).map(([key, value]) => ({ key, value })),
      },
    ];
  },
};
