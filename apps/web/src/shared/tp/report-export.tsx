import type { ReportInput } from '@kinetix/science-core/reports';
import {
  canonicalReport,
  measure,
  reportLatex,
  reportMarkdown,
  reportSvg,
} from '@kinetix/science-core/reports';
import { Button } from '@kinetix/ui';
import { useState } from 'react';
import { download } from '@/lib/download';
import './tp.css';

export type ReportFormat = 'markdown' | 'json' | 'svg' | 'png' | 'latex' | 'print';

function fileStem(input: ReportInput): string {
  return input.title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

async function exportReport(format: ReportFormat, input: ReportInput): Promise<void> {
  const stem = fileStem(input) || 'rapport-laboratoire';
  if (format === 'markdown') {
    download(reportMarkdown(input), `${stem}.md`, 'text/markdown');
    return;
  }
  if (format === 'json') {
    download(canonicalReport(input), `${stem}.json`, 'application/json');
    return;
  }
  if (format === 'latex') {
    download(reportLatex(input), `${stem}.tex`, 'text/x-tex');
    return;
  }
  if (format === 'print') {
    window.print();
    return;
  }
  const svg = reportSvg(input);
  if (format === 'svg') {
    download(svg, `${stem}.svg`, 'image/svg+xml');
    return;
  }
  const height = Number(svg.match(/height="(\d+)"/)?.[1]);
  if (!Number.isFinite(height) || height <= 0) throw new Error('Dimensions du SVG de rapport invalides.');
  const { rasterize } = await import('@kinetix/viz/export');
  download(await rasterize(svg, 1240, height, 2), `${stem}.png`, 'image/png');
}

export function ReportExportButtons({ input, disabled = false }: { input: ReportInput; disabled?: boolean }) {
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const run = (format: ReportFormat) => {
    setNotice(null);
    setError(null);
    void exportReport(format, input).then(
      () => setNotice(format === 'print' ? 'Aperçu A4 ouvert pour impression.' : 'Export généré localement.'),
      (cause: unknown) => {
        const message = cause instanceof Error ? cause.message : String(cause);
        setError(message);
        console.error('Export du rapport impossible.', cause);
      },
    );
  };
  return (
    <section aria-labelledby="exports-rapport-title" className="mt-5">
      <h3 id="exports-rapport-title" className="font-semibold text-lg">
        Exporter le compte rendu
      </h3>
      <p className="mt-1 text-ink-muted text-sm">
        Markdown, JSON canonique, SVG assaini, PNG, LaTeX/TikZ et aperçu A4 imprimable.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {(
          [
            ['markdown', 'Markdown'],
            ['json', 'JSON'],
            ['svg', 'SVG'],
            ['png', 'PNG'],
            ['latex', 'LaTeX / TikZ'],
            ['print', 'Imprimer A4'],
          ] as const
        ).map(([format, label]) => (
          <Button
            key={format}
            size="sm"
            variant={format === 'print' ? 'secondary' : 'ghost'}
            disabled={disabled}
            onClick={() => run(format)}
          >
            {label}
          </Button>
        ))}
      </div>
      {disabled && (
        <p className="mt-2 text-ink-muted text-sm">
          Saisissez une mesure valide et une conclusion pour activer les exports.
        </p>
      )}
      {notice && (
        <p role="status" className="mt-3 text-ok text-sm">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-danger text-sm">
          {error}
        </p>
      )}
    </section>
  );
}

export function ReportPreview({ input }: { input: ReportInput }) {
  const rows = measure(input.measurements);
  return (
    <article
      id="rapport-a4"
      aria-label="Aperçu A4 du compte rendu"
      className="report-a4 mx-auto mt-5 bg-white text-slate-900 shadow-sm"
    >
      <header className="border-slate-300 border-b pb-4">
        <p className="font-mono text-xs uppercase tracking-wide text-slate-500">
          KINETIX LAB · cahier de laboratoire
        </p>
        <h2 className="mt-2 font-bold text-2xl">{input.title}</h2>
        <p className="mt-2 text-sm">
          <strong>Objectif.</strong> {input.objective}
        </p>
      </header>
      <section className="mt-5">
        <h3 className="font-semibold">Protocole</h3>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
          {input.protocol.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>
      <section className="mt-5">
        <h3 className="font-semibold">Théorie vs mesure</h3>
        {rows.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">
            Aucune mesure saisie : le tableau reste volontairement vide.
          </p>
        ) : (
          <table className="mt-2 w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-slate-300 border-b">
                <th className="py-2 pr-3">Grandeur</th>
                <th className="py-2 pr-3 text-right">Théorie</th>
                <th className="py-2 pr-3 text-right">Mesure</th>
                <th className="py-2 text-right">Erreur relative</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-slate-200 border-b">
                  <td className="py-2 pr-3">
                    {row.label}
                    {row.unit ? ` (${row.unit})` : ''}
                  </td>
                  <td className="py-2 pr-3 text-right tnum">{row.theory}</td>
                  <td className="py-2 pr-3 text-right tnum">{row.measurement}</td>
                  <td className="py-2 text-right tnum">
                    {row.errorRelativePct === null ? 'N/A' : `${row.errorRelativePct.toFixed(3)} %`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <section className="mt-5">
        <h3 className="font-semibold">Conclusion</h3>
        <p className="mt-2 text-sm">{input.conclusion || 'Conclusion à rédiger à partir de la mesure.'}</p>
      </section>
    </article>
  );
}
