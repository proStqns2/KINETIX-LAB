import { MODULES, SOON } from '@kinetix/lab-registry';
import { describe, expect, it } from 'vitest';
import { SOON_CONTENT } from './content';

describe('contenu des pages à venir', () => {
  it('couvre chaque module et propose une destination réelle', () => {
    const modulePaths = new Set(MODULES.map((module) => module.path));
    for (const module of SOON) {
      const content = SOON_CONTENT[module.path];
      expect(content, module.path).toBeDefined();
      expect(content?.features.length, module.path).toBeGreaterThan(0);
      const target = module.meanwhile?.path ?? content?.available?.path ?? '/';
      expect(modulePaths.has(target) || target === '/', module.path).toBe(true);
    }
  });
});
