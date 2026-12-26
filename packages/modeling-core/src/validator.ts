import type { LabEdge, LabExercise, LabNode, LabProject } from './schema';
import { type ComplianceScore, complianceScore, traceabilityIndex } from './traceability';

export type Severity = 'error' | 'warning' | 'info';

export interface Diagnostic {
  ruleId: string;
  severity: Severity;
  title: string;
  detail: string;
  nodeIds: string[];
  edgeIds: string[];
}

export interface ObjectiveResult {
  id: string;
  label: string;
  ruleId: string;
  expectation: 'absent' | 'present';
  passed: boolean;
  observed: number;
}

export interface ValidationResult {
  diagnostics: Diagnostic[];
  errors: Diagnostic[];
  warnings: Diagnostic[];
  objectives: ObjectiveResult[];
  score: ComplianceScore;
  traceability: ReturnType<typeof traceabilityIndex>;
  emptyModel: boolean;
  valid: boolean;
}

interface RuleContext {
  project: LabProject;
  nodes: Map<string, LabNode>;
  edges: LabEdge[];
}

type Rule = (context: RuleContext) => string[];

const diagnostic = (
  ruleId: string,
  severity: Severity,
  title: string,
  detail: string,
  nodes: LabNode[] = [],
  edges: LabEdge[] = [],
): Diagnostic => ({
  ruleId,
  severity,
  title,
  detail,
  nodeIds: nodes.map((node) => node.id),
  edgeIds: edges.map((edge) => edge.id),
});

const uniqueIds = ({ project }: RuleContext): string[] => {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const item of [...project.nodes, ...project.edges]) {
    if (seen.has(item.id)) duplicates.add(item.id);
    seen.add(item.id);
  }
  return [...duplicates];
};

const missingEndpoints = ({ project, nodes }: RuleContext): string[] =>
  project.edges
    .filter((edge) => !nodes.has(edge.source) || !nodes.has(edge.target))
    .map((edge) => `${edge.id} → ${edge.source}/${edge.target}`);

const selfEdges = ({ project }: RuleContext): string[] =>
  project.edges.filter((edge) => edge.source === edge.target).map((edge) => edge.id);

const requirementWithoutRelation = ({ project, nodes }: RuleContext): string[] => {
  const related = new Set<string>();
  const relations: LabEdge['kind'][] = ['satisfy', 'verify', 'deriveReqt', 'refine', 'trace', 'allocate'];
  for (const edge of project.edges) {
    if (!relations.includes(edge.kind)) continue;
    if (nodes.get(edge.source)?.kind === 'requirement') related.add(edge.source);
    if (nodes.get(edge.target)?.kind === 'requirement') related.add(edge.target);
  }
  return project.nodes
    .filter((node) => node.kind === 'requirement' && !related.has(node.id))
    .map((node) => node.id);
};

const badRequirementRelation = ({ project, nodes }: RuleContext): string[] => {
  const expectedSource = new Set<LabEdge['kind']>([
    'satisfy',
    'verify',
    'deriveReqt',
    'refine',
    'trace',
    'allocate',
  ]);
  return project.edges
    .filter((edge) => {
      const source = nodes.get(edge.source);
      const target = nodes.get(edge.target);
      if (source?.kind === 'requirement' && expectedSource.has(edge.kind)) {
        return (
          target?.kind !== 'block' && target?.kind !== 'interfaceBlock' && target?.kind !== 'requirement'
        );
      }
      if (target?.kind === 'requirement' && expectedSource.has(edge.kind)) {
        return source?.kind !== 'block' && source?.kind !== 'interfaceBlock';
      }
      return false;
    })
    .map((edge) => edge.id);
};

const untypedInterface = ({ nodes }: RuleContext): string[] =>
  [...nodes.values()]
    .filter((node) => node.kind === 'interfaceBlock' && !node.attributes?.length)
    .map((node) => node.id);

const undeclaredFlow = ({ nodes }: RuleContext): string[] =>
  [...nodes.values()]
    .filter((node) => node.kind === 'interfaceBlock' && !node.port?.flow)
    .map((node) => node.id);

const allocationLinked = ({ nodes, edges }: RuleContext): string[] => {
  const allocated = new Set<string>();
  for (const edge of edges) {
    if (edge.kind !== 'allocate') continue;
    const source = nodes.get(edge.source);
    const target = nodes.get(edge.target);
    if (
      source?.kind === 'interfaceBlock' &&
      (target?.kind === 'block' || target?.kind === 'interfaceBlock')
    ) {
      allocated.add(source.id);
    }
    if (
      target?.kind === 'interfaceBlock' &&
      (source?.kind === 'block' || source?.kind === 'interfaceBlock')
    ) {
      allocated.add(target.id);
    }
  }
  return [...nodes.values()]
    .filter((node) => node.kind === 'interfaceBlock' && !allocated.has(node.id))
    .map((node) => node.id);
};

const messageOnLifelines = ({ nodes, edges }: RuleContext): string[] =>
  edges
    .filter((edge) => {
      if (edge.kind !== 'message') return false;
      return nodes.get(edge.source)?.kind !== 'lifeline' || nodes.get(edge.target)?.kind !== 'lifeline';
    })
    .map((edge) => edge.id);

const transitionNeedsEvent = ({ nodes, edges }: RuleContext): string[] =>
  edges
    .filter((edge) => {
      if (edge.kind !== 'transition') return false;
      return (
        nodes.get(edge.source)?.kind !== 'umlState' ||
        nodes.get(edge.target)?.kind !== 'umlState' ||
        !edge.event?.trim()
      );
    })
    .map((edge) => edge.id);

const includeExtendOnUseCases = ({ nodes, edges }: RuleContext): string[] =>
  edges
    .filter((edge) => {
      if (edge.kind !== 'include' && edge.kind !== 'extend') return false;
      return nodes.get(edge.source)?.kind !== 'useCase' || nodes.get(edge.target)?.kind !== 'useCase';
    })
    .map((edge) => edge.id);

/** Règles activation par objectif ; les erreurs structurelles sont toujours exécutées. */
export const OBJECTIVE_RULES: Record<string, { title: string; severity: Severity; run: Rule }> = {
  'requirement-linked': { title: 'Exigences reliées', severity: 'warning', run: requirementWithoutRelation },
  'requirement-relation': {
    title: 'Relations d’exigence cohérentes',
    severity: 'error',
    run: badRequirementRelation,
  },
  'interface-typed': { title: 'Interfaces typées', severity: 'warning', run: untypedInterface },
  'flow-declared': { title: 'Flux d’interface déclarés', severity: 'warning', run: undeclaredFlow },
  'allocation-linked': { title: 'Interfaces allouées au bloc', severity: 'warning', run: allocationLinked },
  'messages-on-lifelines': {
    title: 'Messages entre lignes de vie',
    severity: 'error',
    run: messageOnLifelines,
  },
  'transition-event': { title: 'Transitions datées et typées', severity: 'error', run: transitionNeedsEvent },
  'usecase-relations': {
    title: 'Relations entre cas d’utilisation',
    severity: 'error',
    run: includeExtendOnUseCases,
  },
};

const runRule = (ruleId: string, context: RuleContext): string[] => {
  const rule = OBJECTIVE_RULES[ruleId];
  if (!rule) throw new Error(`Règle d’objectif inconnue : ${ruleId}`);
  return rule.run(context);
};

const structuralRules = (context: RuleContext): Diagnostic[] => {
  const { project } = context;
  const result: Diagnostic[] = [];
  const duplicates = uniqueIds(context);
  if (duplicates.length) {
    result.push(
      diagnostic(
        'structure-unique-id',
        'error',
        'Identifiants uniques',
        `Identifiants répétés : ${duplicates.join(', ')}.`,
      ),
    );
  }
  const names = project.nodes.map((node) => node.name.trim().toLocaleLowerCase('fr'));
  const duplicateNames = [...new Set(names.filter((name, index) => names.indexOf(name) !== index))];
  if (duplicateNames.length) {
    result.push(
      diagnostic(
        'structure-unique-name',
        'error',
        'Noms de nœuds uniques',
        `Noms répétés : ${duplicateNames.join(', ')}.`,
        project.nodes.filter((node) => duplicateNames.includes(node.name.trim().toLocaleLowerCase('fr'))),
      ),
    );
  }
  const missing = missingEndpoints(context);
  if (missing.length) {
    result.push(diagnostic('structure-endpoint', 'error', 'Extrémités existantes', missing.join(' ; ')));
  }
  const self = selfEdges(context);
  if (self.length) {
    result.push(diagnostic('structure-self-edge', 'error', 'Arête non réflexive', self.join(', ')));
  }
  for (const node of project.nodes) {
    if (node.kind === 'requirement' && !node.text?.trim()) {
      result.push(
        diagnostic(
          'requirement-text',
          'warning',
          'Énoncé d’exigence',
          `L’exigence ${node.id} n’a pas de texte.`,
          [node],
        ),
      );
    }
    if (node.kind === 'interfaceBlock' && node.port && !node.port.flow) {
      result.push(
        diagnostic('port-flow', 'error', 'Flux de port', `Le port de ${node.id} doit déclarer un flux.`, [
          node,
        ]),
      );
    }
  }
  return result;
};

export function validateProject(project: LabProject, exercise?: LabExercise | null): ValidationResult {
  const context: RuleContext = {
    project,
    nodes: new Map(project.nodes.map((node) => [node.id, node])),
    edges: project.edges,
  };
  const diagnostics = structuralRules(context);
  const objectiveIds = new Set(exercise?.objectives.map((objective) => objective.ruleId) ?? []);
  for (const ruleId of objectiveIds) {
    const rule = OBJECTIVE_RULES[ruleId];
    if (!rule) {
      diagnostics.push(
        diagnostic(ruleId, 'error', 'Règle d’objectif inconnue', `La règle ${ruleId} n’existe pas.`),
      );
      continue;
    }
    const details = rule.run(context);
    if (details.length) {
      diagnostics.push(diagnostic(ruleId, rule.severity, rule.title, details.join(' ; ')));
    }
  }
  diagnostics.sort((a, b) => a.ruleId.localeCompare(b.ruleId) || a.detail.localeCompare(b.detail));
  const objectives: ObjectiveResult[] = (exercise?.objectives ?? []).map((objective) => {
    const rule = OBJECTIVE_RULES[objective.ruleId];
    const observed = rule ? runRule(objective.ruleId, context).length : 0;
    const passed = rule ? (objective.expectation === 'absent' ? observed === 0 : observed > 0) : false;
    return { ...objective, passed, observed };
  });
  const emptyModel = project.nodes.length === 0 && project.edges.length === 0;
  const score =
    emptyModel && exercise
      ? { validated: 0, total: objectives.length, percent: null, label: 'N/A — modèle vide' }
      : complianceScore(objectives);
  const valid =
    !emptyModel &&
    diagnostics.every((item) => item.severity !== 'error') &&
    objectives.every((item) => item.passed);
  return {
    diagnostics,
    errors: diagnostics.filter((item) => item.severity === 'error'),
    warnings: diagnostics.filter((item) => item.severity === 'warning'),
    objectives,
    score,
    traceability: traceabilityIndex(project),
    emptyModel,
    valid,
  };
}
