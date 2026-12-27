import { freedom, type Joint } from '@kinetix/domain-kinematics';
import { describe, expect, it } from 'vitest';
import {
  ELEMENTARY_JOINT_CATALOG,
  JOINT_CATALOG,
  jointMatches,
  reductionPoint,
  staticWrenchRows,
  torsorRows,
  transportWrench,
} from './profile';

const pivot: Joint = {
  id: 'A',
  type: 'pivot',
  bodies: ['bati', 'bras'],
  point: [0, 0, 0],
  axis: [0, 0, 1],
};

describe('lexique des liaisons', () => {
  it('calcule une base de torseur pour un pivot', () => {
    const rows = torsorRows(pivot);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.values.slice(0, 3)).toEqual([0, 0, 1]);
  });

  it('ne donne aucun mouvement pour un encastrement', () => {
    expect(torsorRows({ ...pivot, type: 'encastrement' })).toEqual([]);
  });

  it('recherche sans tenir compte des accents', () => {
    expect(jointMatches(pivot, 'rotation')).toBe(true);
    expect(jointMatches(pivot, 'bras')).toBe(true);
    expect(jointMatches(pivot, 'introuvable')).toBe(false);
  });

  it('expose le torseur statique dans l’ordre F puis M, réciproque du mouvement', () => {
    const rows = staticWrenchRows(pivot);
    expect(rows).toHaveLength(5);
    for (const row of rows) {
      expect(row.values).toHaveLength(6);
      // Pivot selon z : Mz est libre, les cinq autres composantes sont des inconnues.
      expect(row.values[5]).toBeCloseTo(0, 12);
    }
    expect(rows.flatMap((row) => row.values)).toContain(1);
  });

  it('annule la puissance des torseurs statiques sur chaque mouvement autorisé', () => {
    const joint: Joint = { ...pivot, point: [1000, 0, 0] };
    const siJoint: Joint = { ...joint, point: [1, 0, 0] };
    const motion = freedom(siJoint, 1);
    for (const row of staticWrenchRows(joint)) {
      const force = row.values.slice(0, 3);
      const moment = row.values.slice(3);
      for (let column = 0; column < motion.cols; column += 1) {
        const angular = [motion.get(0, column), motion.get(1, column), motion.get(2, column)];
        const linear = [motion.get(3, column), motion.get(4, column), motion.get(5, column)];
        const power =
          force.reduce((sum, value, index) => sum + value * (linear[index] ?? 0), 0) +
          moment.reduce((sum, value, index) => sum + value * (angular[index] ?? 0), 0);
        expect(power).toBeCloseTo(0, 10);
      }
    }
  });

  it('transporte un torseur sans changer l’effort resultant', () => {
    const transported = transportWrench([2, 0, 0, 4, 5, 6], [1, 0, 0]);
    expect(transported).toEqual([2, 0, 0, 4, 5, 6]);
    expect(transportWrench([2, 0, 0, 4, 5, 6], [0, 1, 0])).toEqual([2, 0, 0, 4, 5, 8]);
  });

  it('trouve le point de réduction et renvoie null pour un couple pur', () => {
    // F=(1,0,0), M_O=(0,2,0) : P=(0,0,2) donne M_P=(0,0,0).
    expect(reductionPoint([1, 0, 0, 0, 2, 0])).toEqual([0, 0, 2]);
    expect(reductionPoint([0, 0, 0, 1, 2, 3])).toBeNull();
  });

  it('expose 11 contacts élémentaires et 9 usages sans inventer leurs DDL', () => {
    expect(ELEMENTARY_JOINT_CATALOG).toHaveLength(11);
    expect(JOINT_CATALOG).toHaveLength(20);
    expect(new Set(JOINT_CATALOG.map((entry) => entry.id)).size).toBe(20);
    expect(JOINT_CATALOG.filter((entry) => entry.category === 'transmission')).toHaveLength(9);
    expect(
      JOINT_CATALOG.filter((entry) => entry.category === 'transmission').every((entry) => entry.dof === null),
    ).toBe(true);
  });
});
