import {
  analyzeDefinition,
  defaultParams,
  findIsostatic,
  findMechanism,
  genericState,
  type IsostaticResult,
  JOINTS,
  LIBRARY,
  type MechanismDef,
  type Mobility,
  type Params,
} from '@kinetix/domain-kinematics';
import {
  type CurrentModel,
  definitionFromSpec,
  describeInterpretation,
  interpret,
  plural,
  type SparkResponse,
} from '@kinetix/spark-core';

/** Données transportées par les arêtes principales. */
export interface Payload {
  prompt: string;
  model?: { def: MechanismDef; params: Params };
  mobility?: Mobility;
  spatial?: Mobility;
  isostatic?: IsostaticResult;
  report: string[];
}

export interface SessionMemory {
  current?: CurrentModel;
}

export interface HandlerInput {
  payload: Payload;
  /** Références des sous-nœuds reliés à l'agent. */
  resources: ReadonlySet<string>;
  memory: SessionMemory;
  askServer?: ((prompt: string) => Promise<SparkResponse>) | undefined;
}

export interface HandlerOutput {
  payload: Payload;
  summary: string;
  data: unknown;
  used: string[];
  branch?: 'true' | 'false';
}

type Handler = (input: HandlerInput) => HandlerOutput | Promise<HandlerOutput>;

const append = (payload: Payload, ...lines: string[]): Payload => ({
  ...payload,
  report: [...payload.report, ...lines],
});

const interpreter: Handler = async ({ payload, resources, memory, askServer }) => {
  const remembers = resources.has('memory.session');
  const used = ['tool.library', ...(remembers ? ['memory.session'] : [])];
  const result = interpret(payload.prompt, remembers ? memory.current : undefined);

  if (result.kind !== 'unknown') {
    const { def, params } = result;
    if (remembers) memory.current = { def, params };
    const text = describeInterpretation(result);
    return {
      payload: append({ ...payload, model: { def, params } }, text),
      summary: text,
      data: { mechanism: def.id, params, unassigned: result.unassigned },
      used: [...used, resources.has('model.local') ? 'model.local' : 'tool.library'],
    };
  }

  if (!resources.has('model.server')) {
    throw new Error(
      `${result.reason} Citez par exemple « bielle-manivelle » ou reliez le modèle « IA serveur ».`,
    );
  }
  if (!askServer) throw new Error("L'IA serveur n'est pas accessible depuis cet environnement.");
  const answer = await askServer(payload.prompt);
  if (!answer.ok) throw new Error(`${result.reason} IA serveur : ${answer.message}`);
  const def = definitionFromSpec(answer.spec);
  const text = `« ${def.name} » proposé par ${answer.model} en ${plural(answer.attempts, 'essai')}.`;
  return {
    payload: append({ ...payload, model: { def, params: {} } }, text),
    summary: text,
    data: answer.spec,
    used: [...used, 'model.server'],
  };
};

const needModel = (payload: Payload): { def: MechanismDef; params: Params } => {
  if (!payload.model) throw new Error("Aucun mécanisme en entrée : placez l'agent Interprète en amont.");
  return payload.model;
};

const kinematics: Handler = ({ payload }) => {
  const { def, params } = needModel(payload);
  const problem = def.check(params);
  if (problem) throw new Error(problem);
  const mobility = analyzeDefinition(def, params, def.space).generic;
  const spatial = def.space === 'spatial' ? mobility : analyzeDefinition(def, params, 'spatial').generic;
  const { S, L, gamma, Ic, Ec, rc, m, h } = mobility;
  const text = `${S} solides, ${L} liaisons, γ = ${gamma} : m = ${m}, h = ${h} (${def.space}).`;
  const proof = `Rang ${rc} pour ${Ec} équations et ${Ic} inconnues ; dans l'espace h = ${spatial.h}.`;
  return {
    payload: append({ ...payload, mobility, spatial }, text, proof),
    summary: text,
    data: { plan_ou_spatial: def.space, S, L, gamma, Ic, Ec, rc, m, h, h_spatial: spatial.h },
    used: ['tool.solver', 'model.local'],
  };
};

const isostatic: Handler = ({ payload }) => {
  const { def, params } = needModel(payload);
  const result = findIsostatic(genericState(def, params));
  const [best] = result.proposals;
  const text = best
    ? `Montage isostatique trouvé : ${best.changes
        .map((c) => `${c.id} ${JOINTS[c.from].label.toLowerCase()} → ${JOINTS[c.to].label.toLowerCase()}`)
        .join(', ')} (m = ${best.mobility.m}, h = ${best.mobility.h}).`
    : result.initial.h === 0
      ? 'Le mécanisme est déjà isostatique.'
      : `Aucun montage isostatique de même mobilité parmi les ${result.tested} remplacements testés.`;
  return {
    payload: append({ ...payload, isostatic: result }, text),
    summary: text,
    data: { testees: result.tested, propositions: result.proposals.map((p) => p.changes) },
    used: ['tool.isostatic', 'model.local'],
  };
};

export interface AuditLine {
  id: string;
  name: string;
  expected: string;
  obtained: string;
  ok: boolean;
}

export function auditReference(): AuditLine[] {
  return LIBRARY.map((def) => {
    const { generic: g } = analyzeDefinition(def, defaultParams(def), def.space);
    const show = (r: { S: number; L: number; m: number; h: number }) => `S=${r.S} L=${r.L} m=${r.m} h=${r.h}`;
    const [expected, obtained] = [show(def.expected), show(g)];
    return { id: def.id, name: def.name, expected, obtained, ok: expected === obtained };
  });
}

const auditor: Handler = ({ payload }) => {
  const lines = auditReference();
  const passed = lines.filter((l) => l.ok).length;
  const text = `${passed} mécanismes conformes sur ${lines.length}.`;
  return {
    payload: append(payload, text, ...lines.map((l) => `${l.ok ? '✓' : '✗'} ${l.name} : ${l.obtained}`)),
    summary: text,
    data: lines,
    used: ['tool.reference', 'model.local'],
  };
};

export const HANDLERS: Record<string, Handler> = {
  'trigger.prompt': ({ payload }) => ({
    payload,
    summary: payload.prompt || '(vide)',
    data: { prompt: payload.prompt },
    used: [],
  }),
  'agent.interpreter': interpreter,
  'agent.kinematics': kinematics,
  'agent.isostatic': isostatic,
  'agent.auditor': auditor,
  'condition.hyperstatic': ({ payload }) => {
    if (!payload.spatial) throw new Error('Aucun calcul de h en entrée : placez le Cinématicien en amont.');
    const h = payload.spatial.h;
    return {
      payload,
      summary: `h spatial = ${h} : branche « ${h > 0 ? 'oui' : 'non'} ».`,
      data: { h_spatial: h },
      used: [],
      branch: h > 0 ? 'true' : 'false',
    };
  },
  'output.report': ({ payload }) => ({
    payload,
    summary: `${plural(payload.report.length, 'ligne')} de rapport.`,
    data: payload.report,
    used: [],
  }),
};

export const reviveModel = (id: string, params: Params): CurrentModel | undefined => {
  const def = findMechanism(id);
  return def && { def, params };
};
