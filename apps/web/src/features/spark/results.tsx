import {
  equivalenceClasses,
  JOINTS,
  type MechanismDef,
  type Params,
  type Space,
} from '@kinetix/domain-kinematics';
import { solidColor } from '@kinetix/tokens';
import { Segmented } from '@kinetix/ui';
import { MobilityFigures } from '@/shared/mechanism/mobility';
import { useMobility } from '@/shared/mechanism/use-model';

const SPACES = [
  { value: 'plan', label: 'Dans le plan' },
  { value: 'spatial', label: "Dans l'espace" },
] as const;

interface ResultsProps {
  def: MechanismDef;
  params: Params;
  space: Space;
  onSpace: (space: Space) => void;
}

export function Results({ def, params, space, onSpace }: ResultsProps) {
  const result = useMobility(def, params, space);
  if (!result) return <p className="p-4 text-warn">{def.check(params)}</p>;
  const state = def.at(params, def.driver(params).min);
  const { joints } = state;
  const classes = equivalenceClasses(state);
  const nameOf = (id: string) => state.bodies.find((b) => b.id === id)?.name ?? id;

  const rows = [
    ['Cycles γ = L − S + 1', `${result.L} − ${result.S} + 1 = ${result.gamma}`],
    ['Inconnues Ic', `${result.Ic}`],
    [`Équations Ec = ${space === 'plan' ? 3 : 6} γ`, `${result.Ec}`],
    ['Rang du système', `${result.rc}`],
    [
      space === 'plan' ? 'Grübler sans rang' : 'Kutzbach sans rang',
      `Ic − Ec = ${result.Ic} − ${result.Ec} = ${result.grubler}`,
    ],
  ] as const;

  return (
    <>
      <div>
        {def.space === 'plan' && (
          <div className="border-line border-b px-4 py-3">
            <Segmented label="Hypothèse de calcul" value={space} options={SPACES} onChange={onSpace} />
          </div>
        )}
        <MobilityFigures result={result} />
      </div>
      <dl className="px-4 py-3 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-4 py-1">
            <dt className="text-ink-muted">{label}</dt>
            <dd className="text-right font-mono tnum">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="px-4 py-3">
        <h2 className="mb-1.5 font-semibold">Liaisons</h2>
        <ul className="text-sm">
          {joints.map((j) => (
            <li key={j.id} className="flex items-baseline gap-3 py-1">
              <span className="w-6 shrink-0 font-bold">{j.id}</span>
              <span>{j.name ?? JOINTS[j.type].label}</span>
              <span className="ml-auto text-right text-ink-muted">
                {nameOf(j.bodies[0])} / {nameOf(j.bodies[1])}
              </span>
            </li>
          ))}
        </ul>
        <ul
          className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-ink-muted text-sm"
          aria-label="Couleurs des solides"
        >
          {classes.map((group, i) => (
            <li key={group.id} className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-1 w-4 rounded-full"
                style={{ backgroundColor: solidColor(i) }}
              />
              {group.name}
            </li>
          ))}
        </ul>
        {def.note && <p className="mt-3 text-ink-muted text-sm">{def.note}</p>}
      </div>
    </>
  );
}
