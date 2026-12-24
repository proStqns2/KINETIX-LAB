import type { VersionInfo } from '@kinetix/spark-core';

declare const __BUILD_INFO__: Omit<VersionInfo, 'environment'> | undefined;

/** Injecté à la compilation par `scripts/build-info.mjs`. */
export const BUILD_INFO: Omit<VersionInfo, 'environment'> =
  typeof __BUILD_INFO__ === 'undefined'
    ? {
        name: 'kinetix-lab',
        version: '0.0.0',
        sha: 'dev',
        shortSha: 'dev',
        branch: null,
        builtAt: new Date(0).toISOString(),
      }
    : __BUILD_INFO__;
