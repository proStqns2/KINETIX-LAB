/** Réduit les polices au strict nécessaire. Sources OFL, voir docs/credits.md. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import subsetFont from 'subset-font';

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String.fromCodePoint(a + i)).join('');
const FRENCH = `${range(0x20, 0x7e)}${range(0xa0, 0xff)}ŒœŸ–—‘’“”…•‰€™‹›\u202f\u2009\u2011`;
const MATH = `xyzXYZ0123456789${range(0x370, 0x3ff)}\u20d7${range(0x2190, 0x21ff)}${range(0x2200, 0x22ff)}₀₁₂₃₄₅₆₇₈₉⁰¹²³⁴⁵⁶⁷⁸⁹✓✗`;
const ARABIC = `${range(0x600, 0x6ff)} .،:()0123456789`;

const jobs = [
  [
    'archivo',
    process.argv[2],
    FRENCH,
    { wdth: { min: 100, max: 125, default: 100 }, wght: { min: 400, max: 800, default: 400 } },
  ],
  ['math', process.argv[3], MATH, undefined],
  ['arabic', process.argv[4], ARABIC, undefined],
];
mkdirSync('packages/tokens/fonts', { recursive: true });
for (const [name, file, text, variationAxes] of jobs) {
  const out = await subsetFont(readFileSync(file), text, {
    targetFormat: 'woff2',
    ...(variationAxes ? { variationAxes } : {}),
  });
  writeFileSync(`packages/tokens/fonts/${name}.woff2`, out);
  console.log(name, out.length);
}
