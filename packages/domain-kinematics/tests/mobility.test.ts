import { describe, expect, it } from 'vitest';
import {
  analyzeDefinition,
  analyzeMobility,
  defaultParams,
  findIsostatic,
  findMechanism,
  genericState,
  type Joint,
  LIBRARY,
  Matrix,
  type MechanismDef,
  norm,
  rank,
  sub,
  svd,
} from '../src/index';

const get = (id: string) => findMechanism(id) as MechanismDef;

describe('algèbre linéaire', () => {
  it('retrouve les valeurs singulières connues', () => {
    const a = Matrix.fromColumns(2, [
      [3, 4],
      [0, 5],
    ]);
    const { sigma } = svd(a);
    expect(sigma[0]).toBeCloseTo(3 * Math.sqrt(5), 12);
    expect(sigma[1]).toBeCloseTo(Math.sqrt(5), 12);
  });
  it('détecte une colonne dépendante', () => {
    expect(
      rank(
        Matrix.fromColumns(3, [
          [1, 2, 3],
          [2, 4, 6],
          [0, 1, 0],
        ]),
      ),
    ).toBe(2);
  });
});

describe('mécanismes de référence', () => {
  it.each(LIBRARY.map((d) => [d.id, d] as const))('%s : S, L, m et h attendus', (_, def) => {
    const { generic: g } = analyzeDefinition(def, defaultParams(def), def.space);
    expect({ S: g.S, L: g.L, m: g.m, h: g.h }).toEqual(def.expected);
    expect(g.gamma).toBe(g.L - g.S + 1);
    expect(g.m - g.h).toBe(g.Ic - g.Ec);
    expect(g.grubler).toBe(g.m - g.h);
  });

  it('chaque satellite supplémentaire ajoute 1 degré d’hyperstatisme plan, sans changer la mobilité', () => {
    const def = get('train-epicycloidal');
    for (const n of [1, 2, 3, 4]) {
      const { generic } = analyzeDefinition(def, { ...defaultParams(def), n }, 'plan');
      expect(generic.m).toBe(1);
      // S = 3 + n, L = 2 + 3n, γ = 2n, Ic = 2 + 5n, m = 1 ⇒ h = 6n − (1 + 5n) = n − 1
      expect(generic.h).toBe(n - 1);
    }
  });

  it('la bielle-manivelle à pivots parallèles est hyperstatique de degré 3 dans l’espace', () => {
    const def = get('bielle-manivelle');
    const { generic } = analyzeDefinition(def, defaultParams(def), 'spatial');
    expect([generic.m, generic.h]).toEqual([1, 3]);
  });
});

describe('invariance', () => {
  it.each(LIBRARY.map((d) => [d.id, d] as const))('%s : échelle, ordre et sens des liaisons', (_, def) => {
    const state = genericState(def, defaultParams(def));
    const base = analyzeMobility(state, 'spatial');
    const scaled = state.joints.map(
      (j): Joint => ({
        ...j,
        point: [j.point[0] * 1000, j.point[1] * 1000, j.point[2] * 1000],
        ...(j.pitch ? { pitch: j.pitch * 1000 } : {}),
      }),
    );
    const flipped = [...state.joints]
      .reverse()
      .map((j): Joint => ({ ...j, bodies: [j.bodies[1], j.bodies[0]] }));
    for (const joints of [scaled, flipped]) {
      const r = analyzeMobility({ bodies: state.bodies, joints }, 'spatial');
      expect([r.m, r.h, r.rc]).toEqual([base.m, base.h, base.rc]);
    }
  });
});

describe('fermeture géométrique', () => {
  const distance = (def: MechanismDef, q: number, a: string, b: string) => {
    const { joints } = def.at(defaultParams(def), q);
    const p = (id: string) => (joints.find((j) => j.id === id) as Joint).point;
    return norm(sub(p(a), p(b)));
  };
  it('les barres gardent leur longueur sur tout le tour', () => {
    for (let q = 0; q < 360; q += 7) {
      expect(distance(get('bielle-manivelle'), q, 'A', 'B')).toBeCloseTo(120, 9);
      expect(distance(get('quatre-barres'), q, 'A', 'B')).toBeCloseTo(110, 9);
      expect(distance(get('quatre-barres'), q, 'B', 'D')).toBeCloseTo(80, 9);
      expect(distance(get('pantographe'), q, 'A', 'P')).toBeCloseTo(70, 9);
    }
  });
  it('un quatre-barres hors Grashof reste assemblé sur tout son débattement', () => {
    const def = get('quatre-barres');
    const p = { a: 90, b: 60, c: 70, d: 100 };
    const range = def.driver(p);
    expect(range.periodic).toBe(false);
    for (let i = 0; i <= 20; i++) {
      const { joints } = def.at(p, range.min + ((range.max - range.min) * i) / 20);
      const [, A, B, D] = joints as [Joint, Joint, Joint, Joint];
      expect(norm(sub(A.point, B.point))).toBeCloseTo(60, 3);
      expect(norm(sub(B.point, D.point))).toBeCloseTo(70, 3);
    }
  });
});

describe('recherche isostatique', () => {
  it('propose des montages recalculés à h = 0 et même mobilité', () => {
    const def = get('bielle-manivelle');
    const { proposals, initial } = findIsostatic(genericState(def, defaultParams(def)), 50);
    expect(initial.h).toBe(3);
    expect(proposals.length).toBeGreaterThan(0);
    for (const p of proposals) expect([p.mobility.m, p.mobility.h]).toEqual([1, 0]);
    // Montage usuel : rotule en tête de bielle, piston en pivot glissant.
    expect(
      proposals.some(
        (p) =>
          p.changes.length === 2 &&
          p.changes.some((c) => c.id === 'A' && c.to === 'rotule') &&
          p.changes.some((c) => c.id === 'C' && c.to === 'pivot-glissant'),
      ),
    ).toBe(true);
  });

  it('rejette rotule en B + pivot glissant en C : le piston tournerait sur lui-même (m = 2)', () => {
    const def = get('bielle-manivelle');
    const state = genericState(def, defaultParams(def));
    const joints = state.joints.map((j): Joint => {
      if (j.id === 'B') return { ...j, type: 'rotule' };
      if (j.id === 'C') return { ...j, type: 'pivot-glissant' };
      return j;
    });
    const r = analyzeMobility({ bodies: state.bodies, joints }, 'spatial');
    expect([r.m, r.h]).toEqual([2, 1]);
  });
});
