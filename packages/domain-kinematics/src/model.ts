import type { Joint } from './joints';

export type Space = 'plan' | 'spatial';

export interface Body {
  id: string;
  name: string;
  /** Pièces assemblées sans mouvement relatif : même classe d'équivalence. */
  classId?: string;
  /** Une classe de bâti au maximum. */
  ground?: boolean;
}

export interface Mechanism {
  bodies: Body[];
  joints: Joint[];
}
