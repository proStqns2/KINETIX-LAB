import { describe, expect, it } from 'vitest';
import { reportLatex, reportMarkdown, reportSvg } from '../src/reports';
import { TP_DEFINITIONS, theoryFor } from '../src/tp';

const closeTo = (actual: number, expected: number, tolerance = 1e-9) => {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance);
};

describe('bibliothèque de travaux pratiques', () => {
  it('calcule les grandeurs théoriques depuis les modèles', () => {
    expect(TP_DEFINITIONS).toHaveLength(6);
    closeTo(theoryFor('tp01').value, 2);
    closeTo(theoryFor('tp02').value, 1);
    closeTo(theoryFor('tp03').value, 1 / (2 * Math.PI * Math.sqrt(0.1 * 0.00001)));
    closeTo(theoryFor('tp04').value, 8);
    // TP05 : console acier, F = 1000 N, L = 1 m, section 0,05 × 0,1 → σmax = F·L·c/I
    const tp05 = theoryFor('tp05');
    closeTo(tp05.value, (1000 * 1 * 0.05) / ((0.05 * 0.1 ** 3) / 12) / 1e6);
    // TP06 : paroi béton 0,2 m, Ri = 1/8, Re = 1/25 → U = 1 / (0,125 + 0,117647 + 0,04)
    const tp06 = theoryFor('tp06');
    closeTo(tp06.value, 1 / (1 / 8 + 0.2 / 1.7 + 1 / 25));
  });

  it('produit des exports LaTeX et SVG sans script ni résultat deviné', () => {
    const theory = theoryFor('tp04');
    const input = {
      title: 'TP04 <Thévenin>',
      objective: 'Vérifier E_th & R_th.',
      protocol: ['Relever R1 et R2.'],
      measurements: [
        { id: theory.id, label: theory.label, unit: theory.unit, theory: theory.value, measurement: 8.4 },
      ],
      conclusion: 'Écart mesuré.',
    };
    const latex = reportLatex(input);
    expect(latex).toContain('\\documentclass[11pt]{article}');
    expect(latex).toContain('\\usepackage{tikz}');
    expect(latex).toContain('TP04 \\textless{}Thévenin\\textgreater{}');
    const svg = reportSvg(input);
    expect(svg).toContain('&lt;Thévenin&gt;');
    expect(svg).not.toContain('<script');
    expect(reportMarkdown(input)).toContain('5.000 %');
  });
});
