import { defaultParams, findMechanism } from '@kinetix/domain-kinematics';
import { describe, expect, it } from 'vitest';
import { sparkReport, sparkReportCsv } from './report';

const def = findMechanism('bielle-manivelle');
if (!def) throw new Error('Mécanisme de référence absent');
const params = { ...defaultParams(def), r: 45, l: 140 };
const report = sparkReport(def, params, 90, { now: new Date('2026-01-01T00:00:00.000Z') });

describe('dossier SI-Spark', () => {
  it('recalcule les dimensions, la pose et la mobilité générique', () => {
    expect(report.format).toBe('kinetix-spark-report');
    expect(report.parameters).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: 'r', value: 45, unit: 'mm' }),
        expect.objectContaining({ id: 'l', value: 140, unit: 'mm' }),
      ]),
    );
    expect(report.pose.outputs).toHaveLength(3);
    expect(report.mobility).toMatchObject({ S: 4, L: 4, m: 1, h: 0 });
    expect(report.joints).toHaveLength(4);
    expect(report.assumptions.join(' ')).toContain('quatre positions');
  });

  it('conserve l’hypothèse spatiale choisie pour le dossier', () => {
    const spatial = sparkReport(def, params, 90, { space: 'spatial' });
    expect(spatial.analysisSpace).toBe('spatial');
    expect(spatial.mobility.space).toBe('spatial');
    expect(spatial.mobility).toMatchObject({ m: 1, h: 3 });
  });

  it('produit un CSV lisible avec les unités et les preuves', () => {
    const csv = sparkReportCsv(report);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('Rayon de manivelle (r)');
    expect(csv).toContain('"45","mm"');
    expect(csv).toContain('"Mobilité m","1"');
    expect(csv).toContain('"Hyperstatisme h","0"');
    expect(csv).toContain('Contacts cinématiques');
  });
});
