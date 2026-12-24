import { z } from 'zod';

const id = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);
const finite = z.number().finite();
const position = z.object({ x: finite, y: finite }).strict();

export const NODE_KINDS = [
  'requirement',
  'block',
  'interfaceBlock',
  'valueType',
  'constraintBlock',
  'activityAction',
  'state',
  'port',
  'actor',
  'useCase',
  'class',
  'lifeline',
  'umlState',
] as const;
export const EDGE_KINDS = [
  'satisfy',
  'verify',
  'deriveReqt',
  'refine',
  'trace',
  'allocate',
  'composition',
  'aggregation',
  'flow',
  'binding',
  'transition',
  'association',
  'include',
  'extend',
  'generalization',
  'dependency',
  'message',
] as const;
export const FLOW_KINDS = ['énergie', 'matière', 'information'] as const;
export const DIRECTIONS = ['in', 'out', 'inout'] as const;
export const VISIBILITIES = ['public', 'private', 'protected', 'package'] as const;

export const LabNode = z
  .object({
    id,
    kind: z.enum(NODE_KINDS),
    name: z.string().trim().min(1).max(80),
    position,
    stereotype: z.string().max(60).optional(),
    text: z.string().max(4000).optional(),
    port: z
      .object({ direction: z.enum(DIRECTIONS), flow: z.enum(FLOW_KINDS) })
      .strict()
      .optional(),
    attributes: z
      .array(
        z
          .object({
            name: z.string().trim().min(1).max(80),
            type: z.string().trim().min(1).max(80),
            visibility: z.enum(VISIBILITIES),
          })
          .strict(),
      )
      .max(100)
      .optional(),
    operations: z.array(z.string().trim().min(1).max(160)).max(100).optional(),
    guard: z.string().max(500).optional(),
    event: z.string().max(500).optional(),
  })
  .strict();

export const LabEdge = z
  .object({
    id,
    kind: z.enum(EDGE_KINDS),
    source: id,
    target: id,
    label: z.string().max(160).optional(),
    flow: z.enum(FLOW_KINDS).optional(),
    guard: z.string().max(500).optional(),
    event: z.string().max(500).optional(),
  })
  .strict();

export const LabProject = z
  .object({
    projectMeta: z
      .object({
        id,
        title: z.string().trim().min(1).max(120),
        mechanismId: z.string().max(80).optional(),
        exerciseId: z.string().max(80).optional(),
        params: z.record(z.string(), finite),
        domain: z.enum(['mécatronique', 'automatique', 'informatique', 'énergie', 'robotique']),
        level: z.enum(['lycée-SI', 'CPGE', 'ingénieur']),
        mode: z.enum(['sysml', 'uml', 'hybride']),
        analysisMode: z.enum(['plan', 'spatial']),
      })
      .strict(),
    nodes: z.array(LabNode).max(500),
    edges: z.array(LabEdge).max(1000),
  })
  .strict();

export const LabExercise = z
  .object({
    id,
    title: z.string().trim().min(1).max(120),
    statement: z.string().trim().min(1).max(4000),
    systemData: z.string().trim().min(1).max(2000),
    objectives: z
      .array(
        z
          .object({
            id,
            label: z.string().trim().min(1).max(240),
            ruleId: z.string().trim().min(1).max(80),
            expectation: z.enum(['absent', 'present']).default('absent'),
          })
          .strict(),
      )
      .max(30),
    hints: z.array(z.string().trim().min(1).max(1000)).max(10),
  })
  .strict();

export type LabNode = z.infer<typeof LabNode>;
export type LabEdge = z.infer<typeof LabEdge>;
export type LabProject = z.infer<typeof LabProject>;
export type LabExercise = z.infer<typeof LabExercise>;
export type LabNodeKind = (typeof NODE_KINDS)[number];
export type LabEdgeKind = (typeof EDGE_KINDS)[number];
export type FlowKind = (typeof FLOW_KINDS)[number];
