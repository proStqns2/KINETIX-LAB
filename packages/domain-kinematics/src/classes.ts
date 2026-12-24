import type { Joint } from './joints';
import type { Body, Mechanism } from './model';

/** Une classe d'équivalence regroupe des pièces sans mouvement relatif. */
export interface EquivalenceClass {
  id: string;
  name: string;
  members: Body[];
  ground: boolean;
}

const classOf = (body: Body): string => body.classId ?? body.id;

/**
 * Construit les classes à partir des identifiants `classId`.
 * Sans `classId`, chaque solide constitue sa propre classe, comme dans la bibliothèque actuelle.
 */
export function equivalenceClasses(mechanism: Mechanism): EquivalenceClass[] {
  const ids = new Set<string>();
  for (const body of mechanism.bodies) {
    if (ids.has(body.id)) throw new Error(`Le solide « ${body.id} » est déclaré deux fois.`);
    ids.add(body.id);
  }

  const groups = new Map<string, Body[]>();
  for (const body of mechanism.bodies) {
    const id = classOf(body);
    const members = groups.get(id) ?? [];
    members.push(body);
    groups.set(id, members);
  }

  const groundClasses = new Set(mechanism.bodies.filter((body) => body.ground).map((body) => classOf(body)));
  if (groundClasses.size > 1)
    throw new Error('Les pièces fixes doivent appartenir à une seule classe de bâti.');

  return [...groups].map(([id, members]) => ({
    id,
    name: members.map((member) => member.name).join(' + '),
    members,
    ground: members.some((member) => member.ground),
  }));
}

/**
 * Ramène le modèle à ses classes et écarte les assemblages internes.
 * Les contacts entre deux classes restent des arcs du graphe et des inconnues du solveur.
 */
export function normalizeMechanism(mechanism: Mechanism): Mechanism {
  const classes = equivalenceClasses(mechanism);
  const classByBody = new Map<string, string>();
  for (const group of classes) for (const member of group.members) classByBody.set(member.id, group.id);

  const joints = mechanism.joints.flatMap((joint): Joint[] => {
    const [a, b] = joint.bodies;
    const classA = classByBody.get(a);
    const classB = classByBody.get(b);
    if (!classA || !classB) throw new Error(`La liaison « ${joint.id} » désigne un solide inconnu.`);
    if (classA === classB) return [];
    return [{ ...joint, bodies: [classA, classB] }];
  });

  return {
    bodies: classes.map((group) => ({
      id: group.id,
      name: group.name,
      ground: group.ground,
    })),
    joints,
  };
}
