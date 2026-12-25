import {
  equivalenceClasses,
  JOINTS,
  type MechanismDef,
  normalizeMechanism,
  type Params,
  type Space,
} from '@kinetix/domain-kinematics';
import { solidColor } from '@kinetix/tokens';
import { Badge } from '@kinetix/ui';
import { useMobility } from '@/shared/mechanism/use-model';

const STEPS = [
  'Comprendre le fonctionnement et choisir un repère explicite.',
  'Regrouper les pièces sans mouvement relatif ; le bâti forme une classe.',
  'Identifier chaque contact et sa liaison normalisée.',
  'Tracer le graphe : une classe par sommet, un contact par arc.',
  'Simplifier les assemblages internes et les liaisons équivalentes.',
  'Placer les symboles aux centres et axes réels des liaisons.',
  'Animer ou exporter, puis relire les grandeurs recalculées.',
] as const;

interface AnalysisProps {
  def: MechanismDef;
  params: Params;
  space: Space;
}

function ImageSoon() {
  return (
    <p className="mt-3 flex flex-wrap items-center gap-2 text-ink-muted text-xs">
      Analyse automatique d’image : <Badge tone="neutral">IA serveur</Badge>
      <span>modèle recalculé localement, relecture humaine obligatoire.</span>
      <a
        href="https://linear.app/core-projects/issue/COR-139/analyser-une-image-de-mecanisme-dans-si-spark"
        target="_blank"
        rel="noreferrer"
        className="underline decoration-line-strong underline-offset-4 hover:text-ink"
      >
        COR-139
      </a>
    </p>
  );
}

/** Lecture pédagogique du modèle, sans aucune interprétation d'image implicite. */
export function Analysis({ def, params, space }: AnalysisProps) {
  const mobility = useMobility(def, params, space);
  const problem = def.check(params);
  if (problem) {
    return (
      <details className="border-line border-t px-4 py-3">
        <summary className="cursor-pointer font-semibold">Méthode d’analyse</summary>
        <p className="mt-2 text-warn text-sm">{problem}</p>
        <ImageSoon />
      </details>
    );
  }

  const state = def.at(params, def.driver(params).min);
  const classes = equivalenceClasses(state);
  const contacts = normalizeMechanism(state).joints;
  const internal = state.joints.length - contacts.length;
  const nameOf = (id: string) => classes.find((group) => group.id === id)?.name ?? id;
  const dofOf = (id: string) => mobility?.dofs.find((dof) => dof.id === id)?.dof;

  return (
    <details className="border-line border-t px-4 py-3">
      <summary className="cursor-pointer font-semibold">
        Méthode d’analyse
        <span className="ml-2 font-normal text-ink-muted text-xs">
          {classes.length} classes · {contacts.length} contacts
        </span>
      </summary>
      <div className="mt-3 text-sm">
        <p className="text-ink-muted">
          Repère : {space === 'plan' ? 'plan (x, y), pivots selon z' : 'espace (x, y, z)'}.
        </p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-ink-muted">
          {STEPS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>

        <h3 className="mt-4 font-semibold">Classes d’équivalence</h3>
        <ul className="mt-1.5 space-y-1.5">
          {classes.map((group, index) => (
            <li key={group.id} className="flex items-start gap-2">
              <span
                aria-hidden="true"
                className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: solidColor(index) }}
              />
              <span>
                <span className="font-medium">{group.name}</span>
                {group.ground && <span className="ml-2 text-ink-muted text-xs">bâti</span>}
                {group.members.length > 1 && (
                  <span className="block text-ink-muted text-xs">
                    {group.members.map((member) => member.name).join(' + ')}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>

        <h3 className="mt-4 font-semibold">Contacts cinématiques</h3>
        <ul className="mt-1.5 space-y-1">
          {contacts.map((joint) => {
            const dof = dofOf(joint.id);
            return (
              <li key={joint.id} className="flex items-baseline gap-2">
                <span className="font-bold">{joint.id}</span>
                <span>{joint.name ?? JOINTS[joint.type].label}</span>
                <span className="ml-auto text-right text-ink-muted text-xs">
                  {nameOf(joint.bodies[0])} / {nameOf(joint.bodies[1])}
                  {dof === undefined ? '' : ` · ${dof} ddl`}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-ink-muted text-xs">
          {internal === 0
            ? 'Aucun assemblage interne à écarter.'
            : `${internal} assemblage${internal > 1 ? 's' : ''} interne${internal > 1 ? 's' : ''} écarté${internal > 1 ? 's' : ''} du calcul.`}
        </p>
        <ImageSoon />
      </div>
    </details>
  );
}
