import type { ControlAnalysis, TimeSample } from '@kinetix/science-core/control';
import { type PlotPoint, SvgPlot } from '@/shared/science/svg-plot';

const points = (samples: readonly TimeSample[]): PlotPoint[] =>
  samples.map((sample) => ({ x: sample.t, y: sample.y }));

export function TimeResponseChart({
  current,
  reference,
}: {
  current: TimeSample[];
  reference?: TimeSample[];
}) {
  const series = [
    { label: 'Réglage courant', color: '#38bdf8', points: points(current) },
    ...(reference ? [{ label: 'Réglage de référence', color: '#f59e0b', points: points(reference) }] : []),
  ];
  return (
    <SvgPlot ariaLabel="Réponse temporelle comparée" xLabel="Temps t (s)" yLabel="Sortie y" series={series} />
  );
}

export function FrequencyCharts({ analysis }: { analysis: ControlAnalysis }) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <SvgPlot
        ariaLabel="Diagramme de Bode du gain"
        xLabel="Pulsation ω (rad/s, échelle logarithmique)"
        yLabel="Gain (dB)"
        logX
        series={[
          {
            label: 'Boucle ouverte',
            color: '#f59e0b',
            points: analysis.openLoopBode.map((point) => ({ x: point.omega, y: point.gainDb })),
          },
          {
            label: 'Boucle fermée',
            color: '#38bdf8',
            points: analysis.bode.map((point) => ({ x: point.omega, y: point.gainDb })),
          },
        ]}
      />
      <SvgPlot
        ariaLabel="Diagramme de Bode de la phase"
        xLabel="Pulsation ω (rad/s, échelle logarithmique)"
        yLabel="Phase (°)"
        logX
        series={[
          {
            label: 'Phase boucle ouverte',
            color: '#f59e0b',
            points: analysis.openLoopBode.map((point) => ({ x: point.omega, y: point.phase })),
          },
          {
            label: 'Phase boucle fermée',
            color: '#a78bfa',
            points: analysis.bode.map((point) => ({ x: point.omega, y: point.phase })),
          },
        ]}
      />
    </div>
  );
}

export function NyquistChart({ analysis }: { analysis: ControlAnalysis }) {
  return (
    <SvgPlot
      ariaLabel="Diagramme de Nyquist de la boucle ouverte"
      xLabel="Partie réelle"
      yLabel="Partie imaginaire"
      series={[
        {
          label: 'Nyquist',
          color: '#34d399',
          points: analysis.nyquist.map((point) => ({ x: point.re, y: point.im })),
        },
      ]}
    />
  );
}
