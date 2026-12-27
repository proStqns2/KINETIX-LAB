import type { CircuitSpec } from '@kinetix/science-core/circuits';
import { useState } from 'react';
import { scientific } from '@/shared/science/format';

type ComponentId = 'source' | 'r1' | 'r2' | 'l' | 'c' | 'ground' | 'output';

interface ComponentInfo {
  id: ComponentId;
  label: string;
  symbol: string;
  value: string;
  x: number;
  y: number;
}

interface CircuitSchematicProps {
  spec: CircuitSpec;
}

const NODE_WIDTH = 116;
const NODE_HEIGHT = 64;

function CircuitNode({ component, selected }: { component: ComponentInfo; selected: boolean }) {
  const { id, label, symbol, value, x, y } = component;
  return (
    <g data-component-id={id}>
      <rect
        x={x}
        y={y}
        width={NODE_WIDTH}
        height={NODE_HEIGHT}
        rx="8"
        fill={selected ? 'var(--k-accent)' : 'var(--k-surface)'}
        fillOpacity={selected ? 0.22 : 1}
        stroke={selected ? 'var(--k-accent)' : 'var(--k-line-strong)'}
        strokeWidth={selected ? 2.5 : 1.5}
      />
      <text x={x + 12} y={y + 23} fill="var(--k-accent-ink)" fontSize="18" fontWeight="700">
        {symbol}
      </text>
      <text x={x + 12} y={y + 42} fill="var(--k-ink)" fontSize="11" fontWeight="600">
        {label}
      </text>
      <text x={x + 12} y={y + 57} fill="var(--k-ink-muted)" fontSize="10">
        {value}
      </text>
    </g>
  );
}

function Ground({ selected }: { selected: boolean }) {
  return (
    <g data-component-id="ground">
      <path
        d="M360 292v12m-22 0h44m-32 8h20m-12 8h4"
        stroke={selected ? 'var(--k-accent)' : 'var(--k-ink-muted)'}
        strokeWidth="3"
      />
    </g>
  );
}

function Wire({ d }: { d: string }) {
  return <path d={d} fill="none" stroke="var(--k-ink-muted)" strokeWidth="2" strokeLinejoin="round" />;
}

function SchematicCanvas({
  spec,
  components,
  selected,
}: {
  spec: CircuitSpec;
  components: readonly ComponentInfo[];
  selected: ComponentId;
}) {
  const node = (id: ComponentId) => components.find((component) => component.id === id);
  const renderNode = (id: ComponentId) => {
    const component = node(id);
    return component ? <CircuitNode key={id} component={component} selected={selected === id} /> : null;
  };
  const parallel = spec.kind === 'rlc-parallel';
  const second = node('r2') ?? (node('l')?.y === 60 ? node('l') : undefined);
  const right = node('output') ?? node('c') ?? (node('l')?.y !== 60 ? node('l') : undefined);
  const rightCenter = right ? right.x + NODE_WIDTH / 2 : 650;
  const firstWire = second
    ? `M110 150V85H250M360 85H${second.x}`
    : `M110 150V85H250M360 85H${rightCenter}V${right?.y ?? 150}`;
  const secondWire = second && right ? `M${second.x + NODE_WIDTH} 85H${rightCenter}V${right.y}` : '';
  const returnWire = `M${rightCenter} ${(right?.y ?? 150) + NODE_HEIGHT}V300H110V210`;

  return (
    <svg
      viewBox="0 0 800 360"
      role="img"
      aria-label="Schéma électrique du circuit sélectionné"
      className="h-auto min-h-72 w-full"
    >
      <defs>
        <pattern id="circuit-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M24 0H0v24" fill="none" stroke="var(--k-line)" strokeWidth="0.7" opacity="0.55" />
        </pattern>
      </defs>
      <rect width="800" height="360" fill="url(#circuit-grid)" />
      {parallel ? (
        <>
          <Wire d="M110 150V70H700M110 210v80h590" />
          <Wire d="M300 70v86M480 70v86M660 70v86M300 220v70M480 220v70M660 220v70" />
          {renderNode('source')}
          {renderNode('r1')}
          {renderNode('l')}
          {renderNode('c')}
          <circle cx="300" cy="70" r="4" fill="var(--k-accent)" />
          <circle cx="480" cy="70" r="4" fill="var(--k-accent)" />
          <circle cx="660" cy="70" r="4" fill="var(--k-accent)" />
        </>
      ) : (
        <>
          <Wire d={firstWire} />
          {secondWire && <Wire d={secondWire} />}
          <Wire d={returnWire} />
          <Wire d="M360 300v-8" />
          {renderNode('source')}
          {renderNode('r1')}
          {renderNode('r2')}
          {renderNode('l')}
          {renderNode('c')}
          {renderNode('output')}
        </>
      )}
      <Ground selected={selected === 'ground'} />
    </svg>
  );
}

/** Schéma original, lisible et sélectionnable ; les calculs restent ceux du moteur science-core. */
export function CircuitSchematic({ spec }: CircuitSchematicProps) {
  const [selected, setSelected] = useState<ComponentId>('source');
  const hasInductance = spec.kind.startsWith('rl') || spec.kind.startsWith('rlc');
  const hasCapacitance = spec.kind.startsWith('rc') || spec.kind.startsWith('rlc');
  const components: ComponentInfo[] = [
    { id: 'source', label: 'Source AC', symbol: '~', value: `${scientific(spec.voltage)} V`, x: 52, y: 150 },
    {
      id: 'r1',
      label: spec.kind === 'divider' ? 'R1' : 'Résistance',
      symbol: 'R',
      value: `${scientific(spec.resistance)} Ω`,
      x: spec.kind === 'rlc-parallel' ? 242 : 250,
      y: spec.kind === 'rlc-parallel' ? 160 : 60,
    },
  ];

  if (spec.kind === 'divider') {
    components.push({
      id: 'r2',
      label: 'R2',
      symbol: 'R',
      value: `${scientific(spec.resistance2 ?? spec.resistance)} Ω`,
      x: 450,
      y: 60,
    });
    components.push({ id: 'output', label: 'Sortie', symbol: 'Vout', value: 'mesure', x: 592, y: 150 });
  } else if (spec.kind === 'rlc-parallel') {
    components.push(
      { id: 'l', label: 'Bobine', symbol: 'L', value: `${scientific(spec.inductance)} H`, x: 422, y: 160 },
      {
        id: 'c',
        label: 'Condensateur',
        symbol: 'C',
        value: `${scientific(spec.capacitance)} F`,
        x: 602,
        y: 160,
      },
    );
  } else {
    if (hasInductance && hasCapacitance) {
      components.push({
        id: 'l',
        label: 'Bobine',
        symbol: 'L',
        value: `${scientific(spec.inductance)} H`,
        x: 450,
        y: 60,
      });
    }
    if (hasCapacitance) {
      components.push({
        id: 'c',
        label: 'Condensateur',
        symbol: 'C',
        value: `${scientific(spec.capacitance)} F`,
        x: 592,
        y: 150,
      });
    } else if (hasInductance) {
      components.push({
        id: 'l',
        label: 'Bobine',
        symbol: 'L',
        value: `${scientific(spec.inductance)} H`,
        x: 592,
        y: 150,
      });
    }
  }
  components.push({ id: 'ground', label: 'Masse', symbol: '⏚', value: '0 V', x: 330, y: 292 });

  const active = components.find((component) => component.id === selected) ?? components[0];
  if (!active) return null;

  return (
    <section
      aria-labelledby="circuit-schematic-title"
      className="overflow-hidden rounded-lg border border-line-strong bg-surface"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-line border-b px-4 py-3">
        <div>
          <p className="font-mono text-ink-faint text-[11px] uppercase tracking-widest">Éditeur de schéma</p>
          <h2 id="circuit-schematic-title" className="mt-1 font-semibold text-lg">
            Circuit électrique
          </h2>
        </div>
        <span className="rounded-full border border-line-strong px-2.5 py-1 text-ink-muted text-xs">
          SVG interactif · local
        </span>
      </div>
      <div className="grid lg:grid-cols-[12rem_minmax(0,1fr)] xl:grid-cols-[12rem_minmax(0,1fr)_15rem]">
        <aside
          aria-label="Bibliothèque de composants"
          className="border-line border-b p-3 lg:border-r lg:border-b-0"
        >
          <h3 className="px-1 font-semibold text-sm">Composants</h3>
          <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-1">
            {components.map((component) => (
              <button
                key={component.id}
                type="button"
                aria-pressed={selected === component.id}
                onClick={() => setSelected(component.id)}
                className={`flex items-center gap-2 rounded-md border px-2.5 py-2 text-left text-xs transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                  selected === component.id
                    ? 'border-accent bg-accent/10 text-ink'
                    : 'border-line bg-sunken text-ink-muted hover:border-accent hover:text-ink'
                }`}
              >
                <span className="w-7 shrink-0 font-mono text-accent-ink text-base" aria-hidden="true">
                  {component.symbol}
                </span>
                <span>{component.label}</span>
              </button>
            ))}
          </div>
          <p className="mt-4 px-1 text-ink-faint text-[11px] leading-relaxed">
            Sélectionnez un composant dans la palette ; le schéma se met en surbrillance.
          </p>
        </aside>
        <div className="min-w-0 bg-canvas p-2 sm:p-4">
          <SchematicCanvas spec={spec} components={components} selected={selected} />
        </div>
        <aside
          aria-label="Inspecteur du composant"
          className="border-line border-t p-4 lg:col-span-2 xl:col-span-1 xl:border-t-0 xl:border-l"
        >
          <h3 className="font-semibold text-sm">Inspecteur</h3>
          <dl className="mt-3 grid gap-3">
            <div>
              <dt className="text-ink-muted text-xs">Composant</dt>
              <dd className="mt-1 font-medium text-sm">{active.label}</dd>
            </div>
            <div>
              <dt className="text-ink-muted text-xs">Valeur</dt>
              <dd className="mt-1 font-mono text-sm tnum">{active.value}</dd>
            </div>
          </dl>
          <a
            href="#circuit-parameters"
            className="mt-5 inline-flex text-accent-ink text-xs underline underline-offset-4"
          >
            Modifier les paramètres →
          </a>
          <p className="mt-3 text-ink-faint text-[11px] leading-relaxed">
            La topologie est celle du preset sélectionné.
          </p>
        </aside>
      </div>
    </section>
  );
}
