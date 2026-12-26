import {
  analyzeDefinition,
  type MechanismDef,
  type Mobility,
  type Params,
  type Space,
} from '@kinetix/domain-kinematics';
import { useMemo } from 'react';
import { resolveModel, useLab } from '@/store/lab';

export const useModel = (): { def: MechanismDef; params: Params } => {
  const model = useLab((state) => state.model);
  return useMemo(() => resolveModel(model), [model]);
};

/** `null` quand les dimensions ne permettent pas l'assemblage : rien à calculer. */
export const useMobility = (def: MechanismDef, params: Params, space: Space): Mobility | null =>
  useMemo(
    () => (def.check(params) ? null : analyzeDefinition(def, params, space).generic),
    [def, params, space],
  );
