import {
  equivalenceClasses,
  type MechanismState,
  type P2,
  type SceneElement,
} from '@kinetix/domain-kinematics';

/** Fige les variables CSS dans le SVG pour qu'il s'ouvre hors du site. */
export function serializeSvg(svg: SVGSVGElement, background: string | null): string {
  const styles = getComputedStyle(svg);
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  if (background) {
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('width', '100%');
    rect.setAttribute('height', '100%');
    rect.setAttribute('fill', background);
    clone.prepend(rect);
  }
  return new XMLSerializer()
    .serializeToString(clone)
    .replace(/var\(--font-sans\)/g, 'Archivo, Arial, sans-serif')
    .replace(/var\((--[\w-]+)\)/g, (_, name: string) => styles.getPropertyValue(name).trim());
}

/** Rasterise un SVG sérialisé, à l'échelle demandée. */
export async function rasterize(svg: string, width: number, height: number, scale: number): Promise<Blob> {
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D indisponible : export PNG impossible.');
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Export PNG refusé.'))), 'image/png'),
  );
}

const n = (v: number): string => (Math.abs(v) < 5e-4 ? '0' : v.toFixed(3).replace(/\.?0+$/, ''));
const LATEX: Record<string, string> = { '₁': '_1', '₂': '_2', '₃': '_3', '₄': '_4' };
const mathId = (id: string): string => `$${id.replace(/[₁₂₃₄]/g, (c) => LATEX[c] ?? c)}$`;

/** Schéma en TikZ, coordonnées en centimètres. */
export function toTikz(state: MechanismState, name: string): string {
  const all = state.scene.flatMap((e) => ('points' in e ? e.points : 'at' in e ? [e.at] : []));
  const span = Math.max(1, ...all.map(([x]) => x)) - Math.min(0, ...all.map(([x]) => x));
  const k = 11 / span;
  const pt = ([x, y]: P2): string => `(${n(x * k)},${n(y * k)})`;
  const classIndex = new Map(
    equivalenceClasses(state).flatMap((group, i) => group.members.map((member) => [member.id, i] as const)),
  );
  const color = (body: string): string => `solide${(classIndex.get(body) ?? 0) % 7}`;
  const line = (e: Extract<SceneElement, { points: P2[] }>): string =>
    `${e.points.map(pt).join(' -- ')}${e.closed ? ' -- cycle' : ''}`;

  const draw = (e: SceneElement): string => {
    switch (e.kind) {
      case 'bar':
        return `\\draw[line width=2pt, ${color(e.body)}, line cap=round, line join=round] ${line(e)};`;
      case 'outline':
        return `\\draw[thick, ${color(e.body)}] ${line(e)};`;
      case 'trace':
        return `\\draw[gray, dashed, thin] ${line(e)};`;
      case 'disc':
        return `\\draw[thick, ${color(e.body)}] ${pt(e.center)} circle (${n(e.radius * k)});`;
      case 'pivot':
        return `${e.ground === undefined ? '' : `\\bati{${pt(e.at)}}\n  `}\\filldraw[fill=white, thick] ${pt(e.at)} circle (0.13);`;
      case 'contact':
        return `\\draw[thick, rotate around={${n(e.angle)}:${pt(e.at)}}] ${pt(e.at)} ++(0,-0.18) -- ++(0,0.36); \\fill ${pt(e.at)} circle (0.06);`;
      default:
        return `\\node[draw, thick, fill=white, rotate=${n(e.angle)}, minimum width=0.85cm, minimum height=0.42cm] at ${pt(e.at)} {};`;
    }
  };
  const anchors = state.scene.flatMap((e) =>
    'joint' in e ? [`\\node[above right=3pt] at ${pt(e.at)} {${mathId(e.joint)}};`] : [],
  );
  return `% ${name} — schéma généré par KINETIX LAB
\\documentclass[tikz,border=6pt]{standalone}
\\usepackage[T1]{fontenc}
\\definecolor{solide0}{HTML}{4B5563}\\definecolor{solide1}{HTML}{1D4ED8}\\definecolor{solide2}{HTML}{B45309}
\\definecolor{solide3}{HTML}{047857}\\definecolor{solide4}{HTML}{BE185D}\\definecolor{solide5}{HTML}{6D28D9}\\definecolor{solide6}{HTML}{0E7490}
\\newcommand{\\bati}[1]{\\begin{scope}[shift={#1}]\\draw[thick] (0,0) -- (-0.22,-0.38) (0,0) -- (0.22,-0.38) (-0.36,-0.38) -- (0.36,-0.38);
  \\foreach \\x in {-0.3,-0.15,0,0.15,0.3} \\draw (\\x,-0.38) -- ++(-0.12,-0.14);\\end{scope}}
\\begin{document}
\\begin{tikzpicture}
  ${[...state.scene.map(draw), ...anchors].join('\n  ')}
\\end{tikzpicture}
\\end{document}
`;
}
