import { JOINTS, type JointType } from '@kinetix/domain-kinematics';
// Variante élaguable de Zod v4 : ces contrats sont chargés dès l'accueil.
import * as z from 'zod/mini';

const jointTypes = Object.keys(JOINTS) as [JointType, ...JointType[]];
const coordinate = z.number().check(z.gte(-10000), z.lte(10000));
const vec3 = z.array(coordinate).check(z.length(3));
const id = z.string().check(z.regex(/^[A-Za-z0-9_-]{1,24}$/));

const specShape = z.object({
  name: z.string().check(z.minLength(2), z.maxLength(80)),
  summary: z.string().check(z.maxLength(240)),
  space: z.enum(['plan', 'spatial']),
  bodies: z
    .array(
      z.object({
        id,
        name: z.string().check(z.minLength(1), z.maxLength(48)),
        classId: z.optional(id),
        ground: z.boolean(),
      }),
    )
    .check(z.minLength(2), z.maxLength(12)),
  joints: z
    .array(
      z.object({
        id,
        type: z.enum(jointTypes),
        a: id,
        b: id,
        point: vec3,
        axis: vec3,
        pitch: z.optional(z.number().check(z.gte(0.1), z.lte(100))),
      }),
    )
    .check(z.minLength(1), z.maxLength(20)),
});

/** Contrat strict d'un modèle produit par un LLM. Aucun SVG ni code : seulement de la topologie. */
export const MechanismSpec = specShape.check(
  z.superRefine((spec, ctx) => {
    const issue = (message: string) => ctx.addIssue({ code: 'custom', message });
    const bodies = new Set(spec.bodies.map((b) => b.id));
    if (bodies.size !== spec.bodies.length) issue('Deux solides ont le même identifiant.');
    if (new Set(spec.joints.map((j) => j.id)).size !== spec.joints.length)
      issue('Deux liaisons ont le même identifiant.');
    const groundClasses = new Set(spec.bodies.filter((b) => b.ground).map((b) => b.classId ?? b.id));
    if (groundClasses.size !== 1)
      issue('Il faut exactement une classe de bâti (ground: true sur ses pièces fixes).');
    const classGround = new Map<string, boolean>();
    for (const body of spec.bodies) {
      const classId = body.classId ?? body.id;
      if (classGround.has(classId) && classGround.get(classId) !== body.ground)
        issue(`La classe ${classId} mélange des pièces fixes et mobiles.`);
      classGround.set(classId, body.ground);
    }

    for (const j of spec.joints) {
      if (!bodies.has(j.a) || !bodies.has(j.b)) issue(`Liaison ${j.id} : solide inconnu.`);
      if (j.a === j.b) issue(`Liaison ${j.id} : relie un solide à lui-même.`);
      if (Math.hypot(...j.axis) < 1e-6) issue(`Liaison ${j.id} : axe nul.`);
      if (j.type === 'helicoidale' && !j.pitch) issue(`Liaison ${j.id} : pas manquant.`);
    }

    const reached = new Set<string>([spec.bodies[0]?.id ?? '']);
    for (let grew = true; grew; ) {
      grew = false;
      for (const j of spec.joints) {
        if (reached.has(j.a) === reached.has(j.b)) continue;
        reached.add(j.a).add(j.b);
        grew = true;
      }
    }
    for (const b of spec.bodies) if (!reached.has(b.id)) issue(`Le solide ${b.id} est isolé.`);
  }),
);
export type MechanismSpec = z.infer<typeof MechanismSpec>;

/** Schéma JSON transmis au fournisseur pour contraindre sa sortie. */
export const mechanismJsonSchema = (): unknown => {
  const schema = z.toJSONSchema(specShape) as Record<string, unknown>;
  delete schema.$schema;
  return schema;
};

export const SparkRequest = z.object({
  prompt: z.string().check(z.trim(), z.minLength(3), z.maxLength(1500)),
});
export type SparkRequest = z.infer<typeof SparkRequest>;

/** Image base64 sans préfixe data:, limitée à environ 1 Mo avant encodage. */
export const SparkImage = z.object({
  data: z.string().check(z.minLength(1), z.maxLength(1_400_000), z.regex(/^[A-Za-z0-9+/]+={0,2}$/)),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
});
export type SparkImage = z.infer<typeof SparkImage>;

export const SparkImageRequest = z.object({
  prompt: z.string().check(z.trim(), z.minLength(3), z.maxLength(1500)),
  image: SparkImage,
});
export type SparkImageRequest = z.infer<typeof SparkImageRequest>;

export const AI_FAILURES = [
  'not_configured',
  'timeout',
  'circuit_open',
  'http_error',
  'network_error',
  'invalid_output',
  'rate_limited',
  'quota_reached',
  'invalid_request',
] as const;
export type AiFailure = (typeof AI_FAILURES)[number];

export const SparkResponse = z.discriminatedUnion('ok', [
  z.object({
    ok: z.literal(true),
    provider: z.string(),
    model: z.string(),
    attempts: z.number(),
    latencyMs: z.number(),
    spec: MechanismSpec,
  }),
  z.object({
    ok: z.literal(false),
    reason: z.enum(AI_FAILURES),
    /** Code HTTP renvoyé par le fournisseur, tel quel. */
    upstreamStatus: z.nullable(z.number()),
    message: z.string(),
  }),
]);
export type SparkResponse = z.infer<typeof SparkResponse>;

/** Contrat d’un diagnostic optionnel : le contexte deterministic reste une donnée, jamais une instruction. */
export const ProjectDiagnosticRequest = z.object({
  prompt: z.string().check(z.trim(), z.minLength(3), z.maxLength(1500)),
  context: z.string().check(z.maxLength(4000)),
});
export type ProjectDiagnosticRequest = z.infer<typeof ProjectDiagnosticRequest>;

const diagnosticTextShape = {
  message: z.string().check(z.minLength(1), z.maxLength(4000)),
  suggestions: z.array(z.string().check(z.minLength(1), z.maxLength(500))).check(z.maxLength(8)),
};
export const ProjectDiagnosticText = z.object(diagnosticTextShape);
export type ProjectDiagnosticText = z.infer<typeof ProjectDiagnosticText>;
export const ProjectDiagnosticResponse = z.discriminatedUnion('ok', [
  z.object({ ok: z.literal(true), ...diagnosticTextShape, attempts: z.number(), latencyMs: z.number() }),
  z.object({
    ok: z.literal(false),
    reason: z.enum(AI_FAILURES),
    message: z.string(),
    upstreamStatus: z.nullable(z.number()),
    attempts: z.number(),
    latencyMs: z.number(),
  }),
]);
export type ProjectDiagnosticResponse = z.infer<typeof ProjectDiagnosticResponse>;

export const projectDiagnosticJsonSchema = (): unknown => {
  const schema = z.toJSONSchema(ProjectDiagnosticText) as Record<string, unknown>;
  delete schema.$schema;
  return schema;
};

export const TelemetryEntry = z.object({
  at: z.string(),
  provider: z.string(),
  outcome: z.enum(['success', ...AI_FAILURES]),
  status: z.nullable(z.number()),
  latencyMs: z.number(),
});
export type TelemetryEntry = z.infer<typeof TelemetryEntry>;

export const AiHealth = z.object({
  /** Seul état affiché, partout, par le site. */
  state: z.enum(['not_configured', 'unverified', 'operational', 'degraded', 'circuit_open']),
  providers: z.array(
    z.object({
      id: z.string(),
      model: z.string(),
      configured: z.boolean(),
      circuit: z.enum(['closed', 'open', 'half_open']),
      lastSuccessAt: z.nullable(z.string()),
      lastFailure: z.nullable(TelemetryEntry),
    }),
  ),
  timeoutMs: z.number(),
  telemetry: z.array(TelemetryEntry),
});
export type AiHealth = z.infer<typeof AiHealth>;

export const VersionInfo = z.object({
  name: z.string(),
  version: z.string(),
  sha: z.string(),
  shortSha: z.string(),
  branch: z.nullable(z.string()),
  builtAt: z.string(),
  environment: z.string(),
});
export type VersionInfo = z.infer<typeof VersionInfo>;
