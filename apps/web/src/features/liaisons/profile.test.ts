import type { Joint } from '@kinetix/domain-kinematics';
import { describe, expect, it } from 'vitest';
import { JOINT_CATALOG, jointMatches, torsorRows } from './profile';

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

  it('expose le catalogue complet des liaisons', () => {
    expect(JOINT_CATALOG).toHaveLength(11);
  });
});
