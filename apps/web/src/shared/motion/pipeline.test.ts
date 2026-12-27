import { describe, expect, it } from 'vitest';
import { formatDuration, formatSurvey, pendingPhases, runPhases, statDelta, surveySource } from './pipeline';

const PLAN = [
  { id: 'analyse', label: 'Analyse du source' },
  { id: 'csg', label: 'Évaluation des booléens' },
  { id: 'scene', label: 'Maillage de la scène' },
];

/** Horloge factice : chaque appel avance d'un pas fixe. */
function fakeClock(step = 10) {
  let current = 0;
  return () => {
    current += step;
    return current;
  };
}

describe('chronométrage d’atelier', () => {
  it('mesure chaque étape signalée et le total', async () => {
    const clock = fakeClock(5);
    const result = await runPhases(
      PLAN,
      async (mark) => {
        mark('analyse');
        mark('csg');
        mark('scene');
        return 'ok';
      },
      clock,
    );
    expect(result.value).toBe('ok');
    expect(result.error).toBeNull();
    expect(result.phases.map((phase) => phase.status)).toEqual(['done', 'done', 'done']);
    // Chaque marque consomme un pas d'horloge de 5 ms.
    expect(result.phases.map((phase) => phase.ms)).toEqual([5, 5, 5]);
    expect(result.totalMs).toBeGreaterThanOrEqual(15);
  });

  it('conserve les mesures déjà prises quand une étape échoue', async () => {
    const clock = fakeClock(20);
    const result = await runPhases(
      PLAN,
      async (mark) => {
        mark('analyse');
        throw new Error('booléen invalide');
      },
      clock,
    );
    expect(result.value).toBeNull();
    expect(result.error).toBeInstanceOf(Error);
    expect(result.phases[0]).toMatchObject({ id: 'analyse', status: 'done', ms: 20 });
    expect(result.phases[1]).toMatchObject({ id: 'csg', status: 'failed' });
    expect(result.phases[2]).toMatchObject({ id: 'scene', status: 'pending' });
  });

  it('ignore les marques inconnues et borne les durées négatives', async () => {
    let current = 100;
    const clock = () => {
      current -= 10; // horloge qui recule : impossible en pratique, mais on ne casse pas.
      return current;
    };
    const result = await runPhases(
      PLAN,
      async (mark) => {
        mark('inconnue');
        mark('analyse');
        return 1;
      },
      clock,
    );
    expect(result.phases[0]?.status).toBe('done');
    expect(result.phases[0]?.ms).toBe(0);
    expect(result.totalMs).toBe(0);
  });

  it('part d’un plan entièrement en attente', () => {
    expect(pendingPhases(PLAN).every((phase) => phase.status === 'pending' && phase.ms === 0)).toBe(true);
  });
});

describe('écarts et durées', () => {
  it('calcule un écart signé entre deux exécutions', () => {
    expect(statDelta(8, 8)).toEqual({ value: 0, tone: 'flat', label: '=' });
    expect(statDelta(6, 8)).toEqual({ value: 2, tone: 'up', label: '+2' });
    expect(statDelta(800, 418)).toEqual({ value: -382, tone: 'down', label: '\u2212382' });
    expect(statDelta(null, 12)).toBeNull();
    expect(statDelta(Number.NaN, 12)).toBeNull();
  });

  it('formate les durées en unités lisibles', () => {
    expect(formatDuration(0.42)).toBe('0,4 ms');
    expect(formatDuration(41.6)).toBe('42 ms');
    expect(formatDuration(1234)).toBe('1,23 s');
    expect(formatDuration(-4)).toBe('—');
  });
});

describe('analyse du source', () => {
  it('compte lignes utiles, primitives, booléens et commentaires', () => {
    const survey = surveySource(
      [
        '// en-tête',
        'difference() {',
        '  cube([20, 20, 20]);',
        '  /* trou */',
        '  cylinder(h = 40, r = 6);',
        '}',
      ].join('\n'),
    );
    expect(survey.comments).toBe(2);
    expect(survey.lines).toBe(4);
    expect(survey.primitives).toBe(2);
    expect(survey.booleans).toBe(1);
    expect(formatSurvey(survey)).toBe('4 lignes · 2 primitives · 1 booléen · 2 commentaires');
  });

  it('gère les commentaires de bloc sur plusieurs lignes et les sources vides', () => {
    const survey = surveySource('/*\n  bloc\n*/\nunion() { sphere(6); }');
    expect(survey.comments).toBe(3);
    expect(survey.lines).toBe(1);
    expect(survey.primitives).toBe(1);
    expect(formatSurvey(surveySource(''))).toBe('0 ligne');
  });
});
