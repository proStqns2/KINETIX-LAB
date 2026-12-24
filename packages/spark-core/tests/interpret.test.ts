import { defaultParams, findMechanism, LIBRARY, type MechanismDef } from '@kinetix/domain-kinematics';
import { describe, expect, it } from 'vitest';
import { definitionFromSpec, interpret, MechanismSpec, mechanismJsonSchema, runLocal } from '../src/index';

const match = (text: string) => {
  const r = interpret(text);
  if (r.kind !== 'match') throw new Error(`Non reconnu : ${text}`);
  return r;
};

describe('reconnaissance des mécanismes', () => {
  it.each([
    ['Un système bielle-manivelle', 'bielle-manivelle'],
    ['une manivelle de 40 mm entraîne une bielle de 120 mm', 'bielle-manivelle'],
    ['Bras robot 2R avec un coude à 90°', 'bras-2r'],
    ['Mécanisme à 4 barres', 'quatre-barres'],
    ['quadrilatère articulé', 'quatre-barres'],
    ['un pantographe pour agrandir un dessin', 'pantographe'],
    ['Étau à vis', 'etau'],
    ['joint de Cardan à 30°', 'cardan'],
    ['un vérin hydraulique qui lève un levier', 'verin-chape'],
    ['arbre à cames et poussoir', 'came-poussoir'],
    ['train épicycloïdal à 3 satellites', 'train-epicycloidal'],
    ['entraînement du tambour d’une machine à laver', 'machine-a-laver'],
  ])('« %s »', (text, id) => {
    expect(match(text).def.id).toBe(id);
  });
  it('chaque mécanisme est retrouvé par son propre nom', () => {
    for (const def of LIBRARY) expect(match(def.name).def.id).toBe(def.id);
  });
  it('avoue ne pas reconnaître un énoncé hors bibliothèque', () => {
    expect(interpret('un aspirateur sans fil').kind).toBe('unknown');
    expect(interpret('').kind).toBe('unknown');
  });
});

describe('lecture des dimensions', () => {
  it('relie chaque valeur à son paramètre', () => {
    expect(match('bielle-manivelle, manivelle de 35 mm et bielle de 14 cm').params).toMatchObject({
      r: 35,
      l: 140,
    });
  });
  it('accepte la valeur avant le nom et les symboles', () => {
    expect(match('train épicycloïdal : 3 satellites, 24 dents au planétaire').params).toMatchObject({
      n: 3,
      zs: 24,
    });
    expect(match('bielle-manivelle r = 50, l = 200').params).toMatchObject({ r: 50, l: 200 });
  });
  it('un nom dénombrable collé au nombre prime sur le mot précédent', () => {
    expect(match('réducteur planétaire à 3 satellites').params).toMatchObject({ n: 3, zs: 20 });
  });
  it('distingue bras et avant-bras', () => {
    expect(match('bras robot : bras 120 mm, avant-bras 60 mm').params).toMatchObject({ l1: 120, l2: 60 });
  });
  it('borne les valeurs hors plage en le signalant', () => {
    const r = match('bielle-manivelle avec une manivelle de 500 mm');
    expect(r.params.r).toBe(80);
    expect(r.readings[0]?.requested).toBe(500);
  });
  it('signale un nombre non attribué au lieu de le deviner', () => {
    const r = match('machine à laver à 1400 tr/min');
    expect(r.unassigned).toEqual(['1400 tr/min']);
    expect(r.params).toEqual(defaultParams(r.def));
  });
  it('modifie le modèle courant sans le remplacer', () => {
    const def = findMechanism('bielle-manivelle') as MechanismDef;
    const r = interpret('mets la bielle à 180 mm', { def, params: { r: 55, l: 120, e: 0 } });
    expect(r).toMatchObject({ kind: 'patch', params: { r: 55, l: 180, e: 0 } });
  });
});

describe('pipeline local', () => {
  it('bielle-manivelle : 4 solides, 4 liaisons, m = 1, h = 0', () => {
    const run = runLocal('bielle-manivelle');
    expect(run.stages.map((s) => s.status)).toEqual(['done', 'done', 'done', 'done', 'done']);
    expect(run.model?.mobility).toMatchObject({ S: 4, L: 4, m: 1, h: 0 });
  });
  it("s'arrête à l'étape Modèle si la géométrie est impossible", () => {
    const run = runLocal('bielle-manivelle, manivelle 80 mm, bielle 70 mm');
    expect(run.model).toBeNull();
    expect(run.stages.at(-1)).toMatchObject({ name: 'Modèle', status: 'failed' });
  });
});

describe('contrat LLM', () => {
  const spec = {
    name: 'Trois barres',
    summary: 'Triangle articulé',
    space: 'plan',
    bodies: [
      { id: 'b0', name: 'Bâti', ground: true },
      { id: 'b1', name: 'Barre 1', ground: false },
      { id: 'b2', name: 'Barre 2', ground: false },
    ],
    joints: [
      { id: 'A', type: 'pivot', a: 'b0', b: 'b1', point: [0, 0, 0], axis: [0, 0, 1] },
      { id: 'B', type: 'pivot', a: 'b1', b: 'b2', point: [40, 60, 0], axis: [0, 0, 1] },
      { id: 'C', type: 'pivot', a: 'b2', b: 'b0', point: [100, 0, 0], axis: [0, 0, 1] },
    ],
  };
  it('accepte un modèle cohérent et le rend dessinable', () => {
    const def = definitionFromSpec(MechanismSpec.parse(spec));
    expect(def.at({}, 0).scene.filter((e) => e.kind === 'pivot')).toHaveLength(3);
  });
  it.each([
    ['deux bâtis', { ...spec, bodies: spec.bodies.map((b) => ({ ...b, ground: true })) }],
    ['solide inconnu', { ...spec, joints: [{ ...spec.joints[0], b: 'zz' }, ...spec.joints.slice(1)] }],
    ['solide isolé', { ...spec, joints: spec.joints.slice(0, 1) }],
    ['axe nul', { ...spec, joints: [{ ...spec.joints[0], axis: [0, 0, 0] }, ...spec.joints.slice(1)] }],
  ])('rejette : %s', (_, bad) => {
    expect(MechanismSpec.safeParse(bad).success).toBe(false);
  });
  it('accepte les classes sans mélanger les pièces fixes et mobiles', () => {
    const grouped = {
      ...spec,
      bodies: spec.bodies.map((body) =>
        body.id === 'b1' || body.id === 'b2' ? { ...body, classId: 'mobile' } : body,
      ),
    };
    expect(MechanismSpec.safeParse(grouped).success).toBe(true);
    const mixed = {
      ...grouped,
      bodies: grouped.bodies.map((body) => (body.id === 'b1' ? { ...body, ground: true } : body)),
    };
    expect(MechanismSpec.safeParse(mixed).success).toBe(false);
  });
  it('expose un schéma JSON exploitable par le fournisseur', () => {
    expect(mechanismJsonSchema()).toMatchObject({
      type: 'object',
      required: expect.arrayContaining(['joints']),
    });
  });
});
