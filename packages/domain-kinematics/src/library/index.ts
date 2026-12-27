import type { MechanismDef, Params } from '../scene';
import { bielleManivelle } from './bielle-manivelle';
import { bras2R } from './bras-2r';
import { bras3R } from './bras-3r';
import { camePoussoir } from './came-poussoir';
import { cardan } from './cardan';
import { etau } from './etau';
import { machineALaver } from './machine-a-laver';
import { pantographe } from './pantographe';
import { plateformeGuillesee } from './plateforme-guillesee';
import { quatreBarres } from './quatre-barres';
import { trainEpicycloidal } from './train-epicycloidal';
import { verinChape } from './verin-chape';

export const LIBRARY: readonly MechanismDef[] = [
  bielleManivelle,
  bras2R,
  bras3R,
  quatreBarres,
  pantographe,
  etau,
  cardan,
  verinChape,
  camePoussoir,
  trainEpicycloidal,
  machineALaver,
  plateformeGuillesee,
];

const LEGACY_IDS: Readonly<Record<string, string>> = {
  // Identifiant historique conservé pour les projets persistés avant la correction typographique.
  'plateforme-guillesee': 'plateforme-double-glissiere',
};

export const findMechanism = (id: string): MechanismDef | undefined =>
  LIBRARY.find((m) => m.id === id || LEGACY_IDS[id] === m.id);

export const defaultParams = (def: MechanismDef): Params =>
  Object.fromEntries(def.params.map((p) => [p.id, p.default]));

/** Borne et complète des paramètres venant d'une URL, d'un énoncé ou d'un stockage. */
export const sanitizeParams = (def: MechanismDef, params: Params): Params =>
  Object.fromEntries(
    def.params.map((p) => {
      const v = params[p.id];
      const value = v === undefined || !Number.isFinite(v) ? p.default : v;
      return [p.id, Math.min(p.max, Math.max(p.min, value))];
    }),
  );
