import { describe, expect, it } from 'vitest';
import { canonicalReport, relativeError, reportMarkdown } from '../src/reports';

describe('cahier de laboratoire canonique', () => {
  it('calcule l’erreur relative et signale N/A pour une théorie nulle', () => {
    expect(relativeError(100, 105)).toBe(5);
    expect(relativeError(0, 2)).toBeNull();
  });

  it('produit un Markdown et un JSON reproductibles', () => {
    const input = {
      title: 'TP01',
      objective: 'Vérifier la mobilité.',
      protocol: ['Relever la position.', 'Comparer au modèle.'],
      measurements: [{ id: 'm', label: 'Mobilité', unit: '', theory: 2, measurement: 2.1 }],
      conclusion: 'Écart mesuré.',
    };
    expect(reportMarkdown(input)).toContain('| Mobilité | 2 | 2.1 | 5.000 % |');
    expect(canonicalReport(input)).toBe(canonicalReport(input));
    expect(canonicalReport(input)).toContain('"errorRelativePct": 5');
  });
});
