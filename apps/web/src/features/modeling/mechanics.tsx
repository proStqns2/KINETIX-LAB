import type { MechanicalSnapshot } from '@kinetix/modeling-core';
import { Badge } from '@kinetix/ui';

const format = (value: number | null, suffix = ''): string =>
  value === null
    ? 'Non vérifié'
    : `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 4 }).format(value)}${suffix}`;

export function MechanicsPanel({ snapshot }: { snapshot: MechanicalSnapshot | null }) {
  if (!snapshot) return <p className="text-danger text-sm">Mécanisme de référence introuvable.</p>;
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold text-lg">Grandeurs du mécanisme</h2>
        <Badge tone={snapshot.verified ? 'ok' : 'warn'}>
          {snapshot.verified ? 'Vérifié' : 'Non vérifié'}
        </Badge>
      </div>
      {snapshot.message && (
        <p role="alert" className="mt-3 rounded-md border border-warn p-3 text-warn text-sm">
          {snapshot.message}
        </p>
      )}
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-ink-muted">λ = r/l</dt>
          <dd className="font-mono tnum">{format(snapshot.lambda)}</dd>
        </div>
        <div>
          <dt className="text-ink-muted">C = 2r</dt>
          <dd className="font-mono tnum">{format(snapshot.c, ' mm')}</dd>
        </div>
        <div>
          <dt className="text-ink-muted">Course géométrique</dt>
          <dd className="font-mono tnum">{format(snapshot.stroke, ' mm')}</dd>
        </div>
        <div>
          <dt className="text-ink-muted">Rotation complète |e| + r &lt; l</dt>
          <dd>{snapshot.fullRotation === null ? 'Non vérifié' : snapshot.fullRotation ? 'Oui' : 'Non'}</dd>
        </div>
        <div>
          <dt className="text-ink-muted">Mobilité m</dt>
          <dd className="font-mono tnum">{format(snapshot.mobility)}</dd>
        </div>
        <div>
          <dt className="text-ink-muted">Hyperstatisme h</dt>
          <dd className="font-mono tnum">{format(snapshot.hyperstatic)}</dd>
        </div>
      </dl>
      <div className="mt-4 border-line border-t pt-3 text-sm">
        <h3 className="font-medium">Comparaison des formules</h3>
        <p className="mt-1 text-ink-muted">
          Grübler : modèle plan. Kutzbach : modèle spatial. Les hypothèses ne sont pas confondues.
        </p>
        <dl className="mt-2 grid grid-cols-2 gap-3">
          <div>
            <dt className="text-ink-muted">Grübler plan</dt>
            <dd className="font-mono tnum">{format(snapshot.grubler)}</dd>
          </div>
          <div>
            <dt className="text-ink-muted">Kutzbach spatial</dt>
            <dd className="font-mono tnum">{format(snapshot.kutzbach)}</dd>
          </div>
          <div>
            <dt className="text-ink-muted">Plan m / h</dt>
            <dd className="font-mono tnum">
              {format(snapshot.planMobility)} / {format(snapshot.planHyperstatic)}
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">Espace m / h</dt>
            <dd className="font-mono tnum">
              {format(snapshot.spatialMobility)} / {format(snapshot.spatialHyperstatic)}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
