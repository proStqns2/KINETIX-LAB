import type { Space } from '@kinetix/domain-kinematics';

export interface CartoucheData {
  name: string;
  space: Space;
  gamma: number;
  Ns: number;
  Es: number;
  rank: number;
  mobility: number;
  hyperstatic: number;
  formula: number;
  pose: number;
  poseUnit: string;
}

/** Cartouche vectoriel derive des grandeurs du solveur, jamais d’une valeur figée. */
export function Cartouche({
  data,
  x,
  y,
  width,
}: {
  data: CartoucheData;
  x: number;
  y: number;
  width: number;
}) {
  const formula = data.space === 'plan' ? 'Grübler' : 'Kutzbach';
  return (
    <g data-cartouche="true" transform={`translate(${x} ${y})`} fontFamily="var(--font-sans)">
      <title>
        Ns : classes d’équivalence · Es : équations de fermeture · rang : rang numérique du système
      </title>
      <rect width={width} height="66" rx="5" fill="var(--k-surface)" stroke="var(--k-line-strong)" />
      <text x="8" y="14" fill="var(--k-ink)" fontSize="11" fontWeight="700">
        {data.name} · {data.space}
      </text>
      <text x="8" y="30" fill="var(--k-ink-muted)" fontSize="10">
        γ = {data.gamma} · Ns = {data.Ns} · Es = {data.Es} · rang = {data.rank}
      </text>
      <text x="8" y="45" fill="var(--k-ink)" fontSize="10" fontWeight="600">
        m = {data.mobility} · h = {data.hyperstatic} · {formula} = {data.formula}
      </text>
      <text x="8" y="59" fill="var(--k-ink-muted)" fontSize="9">
        Pose θ₁ = {data.pose} {data.poseUnit} · calcul local
      </text>
    </g>
  );
}
