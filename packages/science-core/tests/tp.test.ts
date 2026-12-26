import { describe, expect, it } from 'vitest';
import { reportLatex, reportMarkdown, reportSvg } from '../src/reports';
import { TP_DEFINITIONS, theoryFor } from '../src/tp';

const closeTo = (actual: number, expected: number, tolerance = 1e-9) => {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance);
};

describe('bibliothèque de travaux pratiques', () => {
  it('calcule les grandeurs théoriques depuis les modèles', () => {
    expect(TP_DEFINITIONS).toHaveLength(4);
    closeTo(theoryFor('tp01').value, 2);
    closeTo(theoryFor('tp02').value, 1);
    closeTo(theoryFor('tp03').value, 1 / (2 * Math.PI * Math.sqrt(0.1 * 0.00001)));
    closeTo(theoryFor('tp04').value, 8);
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
