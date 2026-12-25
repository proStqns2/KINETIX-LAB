import {
  analyzeDefinition,
  type analyzeMobility,
  equivalenceClasses,
  JOINTS,
  type MechanismDef,
  normalizeMechanism,
  type Params,
  type Space,
} from '@kinetix/domain-kinematics';

export interface SparkReport {
  format: 'kinetix-spark-report';
  version: 1;
  mechanism: { id: string; name: string; summary: string; space: Space };
  analysisSpace: Space;
  params: Params;
  parameters: { id: string; label: string; symbol: string; value: number; unit: string }[];
  pose: { angle: number; unit: string; outputs: { label: string; value: number; unit: string }[] };
  mobility: ReturnType<typeof analyzeMobility>;
  classes: { id: string; name: string; ground: boolean; members: string[] }[];
  joints: {
    id: string;
    name: string;
    type: string;
    bodies: string[];
    dof: number;
    point: readonly number[];
    axis: readonly number[];
  }[];
  assumptions: string[];
  generatedAt: string;
}

/** Dossier recalculé dans le navigateur : aucune valeur de résultat préenregistrée. */
export function sparkReport(
  def: MechanismDef,
  params: Params,
  angle: number,
  { space = def.space, now = new Date() }: { space?: Space; now?: Date } = {},
): SparkReport {
  const state = def.at(params, angle);
  const normalized = normalizeMechanism(state);
  const mobility = analyzeDefinition(def, params, space).generic;
  const classes = equivalenceClasses(state);
  const names = (ids: readonly string[]) =>
    ids.map((id) => state.bodies.find((body) => body.id === id)?.name ?? id);
  return {
    format: 'kinetix-spark-report',
    version: 1,
    mechanism: { id: def.id, name: def.name, summary: def.summary, space: def.space },
    analysisSpace: space,
    params,
    parameters: def.params.map((param) => ({
      id: param.id,
      label: param.label,
      symbol: param.symbol,
      value: params[param.id] ?? param.default,
      unit: param.unit,
    })),
    pose: { angle, unit: def.driver(params).unit, outputs: state.outputs },
    mobility,
    classes: classes.map((group) => ({
      id: group.id,
      name: group.name,
      ground: group.ground,
      members: names(group.members.map((member) => member.id)),
    })),
    joints: normalized.joints.map((joint) => ({
      id: joint.id,
      name: joint.name ?? JOINTS[joint.type].label,
      type: joint.type,
      bodies: names(joint.bodies),
      dof: mobility.dofs.find((entry) => entry.id === joint.id)?.dof ?? 0,
      point: joint.point,
      axis: joint.axis,
    })),
    assumptions: [
      space === 'plan'
        ? 'Repère plan (x, y) ; axes de pivots selon z.'
        : 'Repère spatial (x, y, z) ; mobilité calculée en configuration générique.',
      'La mobilité générique est recalculée sur quatre positions du mouvement.',
      'Les grandeurs de sortie sont recalculées à la pose affichée.',
      'Vérifier les hypothèses de liaison et la lecture humaine avant fabrication.',
    ],
    generatedAt: now.toISOString(),
  };
}

const escapeCsv = (value: unknown): string => `"${String(value).replaceAll('"', '""')}"`;

/** CSV de lecture tableur ; les sections conservent leurs noms français et les unités explicites. */
export function sparkReportCsv(report: SparkReport): string {
  const rows: unknown[][] = [
    ['SI-Spark — dossier de calcul'],
    ['Mécanisme', report.mechanism.name, report.mechanism.summary],
    ['Hypothèse', report.analysisSpace],
    ['Pose', report.pose.angle, report.pose.unit],
    [],
    ['Paramètres'],
    ['Paramètre', 'Valeur', 'Unité'],
    ...report.parameters.map((param) => [`${param.label} (${param.symbol})`, param.value, param.unit]),
    [],
    ['Grandeurs de sortie'],
    ['Grandeur', 'Valeur', 'Unité'],
    ...report.pose.outputs.map((output) => [output.label, output.value, output.unit]),
    [],
    ['Mobilité'],
    ['S', report.mobility.S],
    ['L', report.mobility.L],
    ['Cycles γ', report.mobility.gamma],
    ['Inconnues Ic', report.mobility.Ic],
    ['Équations Ec', report.mobility.Ec],
    ['Rang', report.mobility.rc],
    ['Mobilité m', report.mobility.m],
    ['Hyperstatisme h', report.mobility.h],
    ['Grübler/Kutzbach sans rang', report.mobility.grubler],
    [],
    ['Classes d’équivalence'],
    ['ID', 'Classe', 'Bâti', 'Membres'],
    ...report.classes.map((group) => [
      group.id,
      group.name,
      group.ground ? 'oui' : 'non',
      group.members.join(' + '),
    ]),
    [],
    ['Contacts cinématiques'],
    ['Contact', 'Nom', 'Type', 'Solides', 'ddl', 'Point x', 'Point y', 'Point z', 'Axe x', 'Axe y', 'Axe z'],
    ...report.joints.map((joint) => [
      joint.id,
      joint.name,
      joint.type,
      joint.bodies.join(' / '),
      joint.dof,
      ...joint.point,
      ...joint.axis,
    ]),
    [],
    ['Hypothèses et limites'],
    ...report.assumptions.map((assumption) => [assumption]),
  ];
  return `\uFEFF${rows.map((row) => row.map(escapeCsv).join(',')).join('\n')}\n`;
}
