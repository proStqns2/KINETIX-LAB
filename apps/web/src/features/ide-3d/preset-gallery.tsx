import { useEffect, useMemo, useState } from 'react';
import type { CadModel } from '@/shared/cad/model';
import type { CadPreset } from '@/shared/cad/presets';
import { buildScadModel } from '@/shared/cad/scad';
import { projectModelThumbnail } from '@/shared/cad/thumbnail';

/** Les presets à booléens passent par le noyau CSG : le modèle arrive après chargement. */
function usePresetModel(source: string): CadModel | null {
  const [model, setModel] = useState<CadModel | null>(null);
  useEffect(() => {
    let cancelled = false;
    buildScadModel(source)
      .then((value) => {
        if (!cancelled) setModel(value);
      })
      .catch(() => {
        if (!cancelled) setModel(null);
      });
    return () => {
      cancelled = true;
    };
  }, [source]);
  return model;
}

interface PresetGalleryProps {
  presets: readonly CadPreset[];
  activeId: string | null;
  onSelect: (preset: CadPreset) => void;
}

function PresetCard({
  preset,
  active,
  onSelect,
}: {
  preset: CadPreset;
  active: boolean;
  onSelect: () => void;
}) {
  const model = usePresetModel(preset.source);
  const thumbnail = useMemo(() => (model ? projectModelThumbnail(model) : []), [model]);

  return (
    <button
      type="button"
      data-preset-id={preset.id}
      aria-pressed={active}
      title={preset.description}
      onClick={onSelect}
      className={`group overflow-hidden rounded-lg border text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
        active
          ? 'border-accent bg-accent/10 shadow-lg shadow-accent/10'
          : 'border-line-strong bg-surface hover:-translate-y-0.5 hover:border-accent/60 hover:bg-elevated'
      }`}
    >
      <span className="relative block h-32 overflow-hidden border-b border-line-strong bg-[#0b1220]">
        <svg viewBox="0 0 320 180" className="size-full" aria-hidden="true">
          <defs>
            <linearGradient id={`grid-${preset.id}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#162235" />
              <stop offset="100%" stopColor="#0b1220" />
            </linearGradient>
          </defs>
          <rect width="320" height="180" fill={`url(#grid-${preset.id})`} />
          <path
            d="M0 150L320 30M0 100L320-20M80 180L320 80M0 180L240 80"
            stroke="#26364a"
            strokeWidth="0.6"
            opacity="0.45"
          />
          {thumbnail.map((triangle) => (
            <polygon
              key={`${triangle.partId}-${triangle.depth}-${triangle.points}`}
              points={triangle.points}
              fill={triangle.color}
              fillOpacity={0.72}
              stroke="#d7e5f5"
              strokeOpacity={0.28}
              strokeWidth="0.45"
            />
          ))}
        </svg>
        <span className="absolute top-2 right-2 rounded-sm border border-white/15 bg-[#0b1220]/85 px-2 py-1 font-medium text-[11px] text-[#e9edf5] backdrop-blur">
          {model ? `${model.parts.length} pièces` : 'calcul…'}
        </span>
      </span>
      <span className="block p-3">
        <span className="flex items-center justify-between gap-2">
          <span className="font-semibold text-sm text-ink">{preset.name}</span>
          <span className="text-accent-ink text-xs opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            Charger →
          </span>
        </span>
        <span className="mt-1 block text-ink-muted text-xs leading-relaxed">{preset.description}</span>
        <span className="mt-3 block text-ink-faint text-[11px]">{preset.license}</span>
        {'note' in preset && <span className="mt-1 block text-warn text-[11px]">{preset.note}</span>}
      </span>
    </button>
  );
}

export function PresetGallery({ presets, activeId, onSelect }: PresetGalleryProps) {
  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {presets.map((preset) => (
        <PresetCard
          key={preset.id}
          preset={preset}
          active={activeId === preset.id}
          onSelect={() => onSelect(preset)}
        />
      ))}
    </div>
  );
}
