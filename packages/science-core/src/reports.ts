import { type Measurement, MeasurementSchema } from './schemas';

export type { Measurement } from './schemas';

/** Erreur relative signée ; une théorie nulle ne produit pas de pourcentage inventé. */
export function relativeError(theory: number, measurement: number): number | null {
  if (!Number.isFinite(theory) || !Number.isFinite(measurement)) throw new Error('Mesure non finie.');
  if (theory === 0) return null;
  return ((measurement - theory) / Math.abs(theory)) * 100;
}

export interface MeasuredValue extends Measurement {
  errorRelativePct: number | null;
}

export function measure(values: readonly Measurement[]): MeasuredValue[] {
  return values.map((value) => {
    const parsed = MeasurementSchema.parse(value);
    return { ...parsed, errorRelativePct: relativeError(parsed.theory, parsed.measurement) };
  });
}

export interface ReportInput {
  title: string;
  objective: string;
  protocol: readonly string[];
  measurements: readonly Measurement[];
  conclusion: string;
}

/** Markdown canonique, sans date ni donnée aléatoire : deux exécutions identiques produisent le même fichier. */
export function reportMarkdown(input: ReportInput): string {
  const rows = measure(input.measurements);
  const lines = [
    `# ${input.title}`,
    '',
    '## Objectif',
    input.objective,
    '',
    '## Protocole',
    ...input.protocol.map((step, index) => `${index + 1}. ${step}`),
    '',
    '## Théorie vs mesure',
    '',
    '| Grandeur | Théorie | Mesure | Erreur relative |',
    '| --- | ---: | ---: | ---: |',
    ...rows.map(
      (row) =>
        `| ${row.unit ? `${row.label} (${row.unit})` : row.label} | ${row.theory} | ${row.measurement} | ${row.errorRelativePct === null ? 'N/A' : `${row.errorRelativePct.toFixed(3)} %`} |`,
    ),
    '',
    '## Conclusion',
    input.conclusion,
    '',
  ];
  return lines.join('\n');
}

export function canonicalReport(input: ReportInput): string {
  const rows = measure(input.measurements);
  return `${JSON.stringify(
    {
      schemaVersion: 1,
      title: input.title,
      objective: input.objective,
      protocol: input.protocol,
      measurements: rows,
      conclusion: input.conclusion,
    },
    null,
    2,
  )}\n`;
}

function latexText(value: string): string {
  const replacements: Readonly<Record<string, string>> = {
    '\\': '\\textbackslash{}',
    '&': '\\&',
    '%': '\\%',
    $: '\\$',
    '#': '\\#',
    _: '\\_',
    '{': '\\{',
    '}': '\\}',
    '~': '\\textasciitilde{}',
    '^': '\\textasciicircum{}',
    '<': '\\textless{}',
    '>': '\\textgreater{}',
  };
  return Array.from(value, (character) => replacements[character] ?? character).join('');
}

/** Document LaTeX autonome ; le cadre TikZ ne dépend d’aucune ressource externe. */
export function reportLatex(input: ReportInput): string {
  const rows = measure(input.measurements);
  const table = rows
    .map(
      (row) =>
        `${latexText(row.label)} & ${row.theory} & ${row.measurement} & ${row.errorRelativePct === null ? 'N/A' : `${row.errorRelativePct.toFixed(3)} \\%`} \\\\`,
    )
    .join('\n');
  return `% Rapport KINETIX LAB — génération déterministe
\\documentclass[11pt]{article}
\\usepackage[T1]{fontenc}
\\usepackage[utf8]{inputenc}
\\usepackage[french]{babel}
\\usepackage{tikz}
\\usepackage{geometry}
\\geometry{margin=2cm}
\\begin{document}
\\section*{${latexText(input.title)}}
\\textbf{Objectif.} ${latexText(input.objective)}
\\subsection*{Protocole}
\\begin{enumerate}
${input.protocol.map((step) => `  \\item ${latexText(step)}`).join('\n')}
\\end{enumerate}
\\subsection*{Théorie vs mesure}
\\begin{center}
\\begin{tabular}{lrrr}
\\hline
Grandeur & Théorie & Mesure & Erreur relative \\\\
\\hline
${table}
\\hline
\\end{tabular}
\\end{center}
\\begin{tikzpicture}[x=1cm,y=1cm]
  \\draw[thick] (0,0) rectangle (16,2.2);
  \\node[anchor=west] at (0.4,1.1) {KINETIX LAB — validation du modèle};
\\end{tikzpicture}
\\subsection*{Conclusion}
${latexText(input.conclusion)}
\\end{document}
`;
}

function xmlText(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

/** SVG autonome : aucun script, aucune image distante et aucun style CSS à assainir. */
export function reportSvg(input: ReportInput): string {
  const rows = measure(input.measurements);
  const width = 1240;
  const rowHeight = 48;
  const height = 300 + rows.length * rowHeight + 150;
  const text = (x: number, y: number, value: string, size = 18): string =>
    `<text x="${x}" y="${y}" font-family="Arial, sans-serif" font-size="${size}" fill="#0b0e14">${xmlText(value)}</text>`;
  const lines = [
    text(48, 58, input.title, 30),
    text(48, 100, `Objectif : ${input.objective}`, 18),
    text(48, 140, 'Protocole', 22),
    ...input.protocol.map((step, index) => text(62, 174 + index * 28, `${index + 1}. ${step}`, 16)),
    text(48, 250 + input.protocol.length * 28, 'Théorie vs mesure', 22),
    text(48, 292 + input.protocol.length * 28, 'Grandeur', 16),
    text(560, 292 + input.protocol.length * 28, 'Théorie', 16),
    text(760, 292 + input.protocol.length * 28, 'Mesure', 16),
    text(970, 292 + input.protocol.length * 28, 'Erreur relative', 16),
    ...rows.map((row, index) => {
      const y = 340 + input.protocol.length * 28 + index * rowHeight;
      const error = row.errorRelativePct === null ? 'N/A' : `${row.errorRelativePct.toFixed(3)} %`;
      return [
        `<line x1="48" x2="1192" y1="${y - 28}" y2="${y - 28}" stroke="#cbd5e1" />`,
        text(48, y, row.label, 16),
        text(560, y, String(row.theory), 16),
        text(760, y, String(row.measurement), 16),
        text(970, y, error, 16),
      ].join('\n');
    }),
    text(48, height - 60, `Conclusion : ${input.conclusion}`, 18),
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${xmlText(input.title)}">\n<rect width="100%" height="100%" fill="#ffffff" />\n${lines.join('\n')}\n</svg>\n`;
}
