import { findMechanism } from '@kinetix/domain-kinematics';
import { findExercise, validateProject } from '@kinetix/modeling-core';
import { analyseCircuit } from '@kinetix/science-core/circuits';
import { analyseControl } from '@kinetix/science-core/control';
import { parseCadModel } from '@/shared/cad/model';
import {
  type KinetixProject,
  normalizeProjectMechanism,
  parseKinetixProject,
  resolveProjectModel,
} from './model';

export interface ProjectCheck {
  id: string;
  severity: 'ok' | 'warning' | 'error';
  title: string;
  detail: string;
}

export interface ProjectDiagnostic {
  checks: ProjectCheck[];
  valid: boolean;
  errors: number;
  warnings: number;
}

const check = (
  id: string,
  severity: ProjectCheck['severity'],
  title: string,
  detail: string,
): ProjectCheck => ({
  id,
  severity,
  title,
  detail,
});

/** Diagnostic local : aucun appel IA, aucune modification implicite du modèle. */
export function diagnoseProject(project: KinetixProject): ProjectDiagnostic {
  const checks: ProjectCheck[] = [];
  const { def, params } = resolveProjectModel(project.models.mechanism);
  const problem = def.check(params);
  checks.push(
    problem
      ? check('mechanism-assembly', 'error', 'Assemblage cinématique', problem)
      : check('mechanism-assembly', 'ok', 'Assemblage cinématique', `${def.name} : dimensions compatibles.`),
  );
  if (!problem) {
    try {
      const state = def.at(params, def.driver(params).min);
      checks.push(
        check(
          'mechanism-topology',
          'ok',
          'Topologie cinématique',
          `${state.bodies.length} solides · ${state.joints.length} liaisons calculées.`,
        ),
      );
    } catch (cause) {
      checks.push(check('mechanism-topology', 'error', 'Topologie cinématique', errorMessage(cause)));
    }
  }

  const exercise = project.models.sysml.projectMeta.exerciseId
    ? findExercise(project.models.sysml.projectMeta.exerciseId)
    : undefined;
  const validation = validateProject(project.models.sysml, exercise);
  for (const diagnostic of validation.errors) {
    checks.push(check(`sysml-${diagnostic.ruleId}`, 'error', diagnostic.title, diagnostic.detail));
  }
  for (const diagnostic of validation.warnings) {
    checks.push(check(`sysml-${diagnostic.ruleId}`, 'warning', diagnostic.title, diagnostic.detail));
  }
  checks.push(
    validation.emptyModel
      ? check('sysml-empty', 'warning', 'Modèle SysML/UML', 'Le canevas est vide ; ajoutez au moins un nœud.')
      : check(
          'sysml-empty',
          'ok',
          'Modèle SysML/UML',
          `${project.models.sysml.nodes.length} nœuds · ${project.models.sysml.edges.length} arêtes.`,
        ),
  );

  try {
    const circuit = analyseCircuit(project.models.circuit);
    checks.push(
      check(
        'circuit',
        'ok',
        'Circuit électrique',
        `Z = ${circuit.impedance.re.toPrecision(project.precision)} ${circuit.impedance.im >= 0 ? '+' : '−'} j${Math.abs(circuit.impedance.im).toPrecision(project.precision)} Ω.`,
      ),
    );
  } catch (cause) {
    checks.push(check('circuit', 'error', 'Circuit électrique', errorMessage(cause)));
  }
  try {
    const control = analyseControl(project.models.control);
    checks.push(
      check(
        'control',
        control.metrics.finite ? 'ok' : 'error',
        'Asservissement / SLCI',
        control.metrics.finite
          ? `Réponse simulée sur ${project.models.control.duration} s, valeur finale ${control.metrics.finalValue.toPrecision(project.precision)}.`
          : 'La réponse du système n’est pas finie.',
      ),
    );
  } catch (cause) {
    checks.push(check('control', 'error', 'Asservissement / SLCI', errorMessage(cause)));
  }
  try {
    const cad = parseCadModel(project.models.cad);
    checks.push(check('cad', 'ok', 'Modèle CAO', `${cad.parts.length} pièces validées.`));
  } catch (cause) {
    checks.push(check('cad', 'error', 'Modèle CAO', errorMessage(cause)));
  }

  const errors = checks.filter((item) => item.severity === 'error').length;
  const warnings = checks.filter((item) => item.severity === 'warning').length;
  return { checks, valid: errors === 0, errors, warnings };
}

export interface AutoCorrectionResult {
  project: KinetixProject;
  corrections: string[];
}

/** Corrections bornées et explicites : paramètres hors limites et texte d’exigence vide. */
export function autoCorrectProject(input: KinetixProject): AutoCorrectionResult {
  const project = parseKinetixProject(input);
  const corrections: string[] = [];
  let mechanism = normalizeProjectMechanism(project.models.mechanism);
  if (!('spec' in mechanism)) {
    const def = findMechanism(mechanism.id);
    if (def) {
      const resolved = resolveProjectModel(mechanism);
      const sanitized = { ...mechanism, params: resolved.params };
      if (JSON.stringify(sanitized) !== JSON.stringify(mechanism)) {
        mechanism = sanitized;
        corrections.push(`Paramètres de ${def.name} bornés aux valeurs admises.`);
      }
    }
  }
  const nodes = project.models.sysml.nodes.map((node) => {
    if (node.kind !== 'requirement' || node.text?.trim()) return node;
    corrections.push(`Texte ajouté pour l’exigence ${node.id}.`);
    return { ...node, text: `Exigence à préciser : ${node.name}` };
  });
  const sysml =
    nodes === project.models.sysml.nodes ? project.models.sysml : { ...project.models.sysml, nodes };
  const next: KinetixProject = {
    ...project,
    metadata: corrections.length
      ? { ...project.metadata, updatedAt: new Date().toISOString() }
      : project.metadata,
    models: {
      ...project.models,
      mechanism,
      ...(corrections.length && !('spec' in mechanism)
        ? {
            sysml: {
              ...sysml,
              projectMeta: { ...sysml.projectMeta, mechanismId: mechanism.id, params: mechanism.params },
            },
          }
        : { sysml }),
    },
  };
  return { project: next, corrections };
}

function errorMessage(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause);
}
