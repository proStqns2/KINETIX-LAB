import { describe, expect, it } from 'vitest';
import { sanitizeSvg } from './sanitize';

describe('sanitizeSvg', () => {
  it('conserve un SVG vectoriel simple', () => {
    expect(
      sanitizeSvg('<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="20" /></svg>'),
    ).toContain('<rect');
  });

  it('refuse les scripts, événements et références externes', () => {
    const result = sanitizeSvg(
      '<svg><script>alert(1)</script><rect onload="alert(2)" href="https://example.com" /></svg>',
    );
    expect(result).not.toContain('script');
    expect(result).not.toContain('onload');
    expect(result).not.toContain('https://example.com');
  });

  it('refuse un document qui n’est pas un SVG', () => {
    expect(() => sanitizeSvg('<html><script>alert(1)</script></html>')).toThrow();
  });
});
