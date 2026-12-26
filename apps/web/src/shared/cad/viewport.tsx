import { Button } from '@kinetix/ui';
import { Link } from '@tanstack/react-router';
import { Component, type ErrorInfo, lazy, type ReactNode, Suspense, useState } from 'react';
import { FallbackViewer } from './fallback';
import type { CadModel } from './model';
import { detectWebGL } from './webgl';

const WebGLViewer = lazy(() => import('./viewer').then((module) => ({ default: module.CadViewer })));

interface ViewportProps {
  children?: ReactNode;
  model: CadModel;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  wireframe: boolean;
  exploded: boolean;
  autoRotate: boolean;
  reducedMotion: boolean;
  resetKey: number;
  showGrid?: boolean;
}

interface BoundaryState {
  error: Error | null;
  stack: string;
}

class ViewportBoundary extends Component<ViewportProps, BoundaryState> {
  override state: BoundaryState = { error: null, stack: '' };
  static getDerivedStateFromError(error: Error): Partial<BoundaryState> {
    return { error };
  }
  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('La vue WebGL de la CAO a échoué.', error);
    this.setState({ stack: info.componentStack ?? '' });
  }
  override render(): ReactNode {
    if (this.state.error) {
      return (
        <div className="flex h-full min-h-80 flex-col gap-3">
          <ViewportRecovery error={this.state.error} stack={this.state.stack} />
          <FallbackViewer {...this.props} reason={`La vue 3D a échoué : ${this.state.error.message}`} />
        </div>
      );
    }
    return this.props.children;
  }
}

/** Boundary locale : une défaillance WebGL ne bloque ni l’édition ni les exports. */
export function CadViewport(props: ViewportProps) {
  const [support] = useState(detectWebGL);
  if (!support.supported) {
    return <FallbackViewer {...props} reason={support.message ?? 'Contexte WebGL absent.'} />;
  }
  return (
    <ViewportBoundary key={props.resetKey} {...props}>
      <Suspense
        fallback={
          <p role="status" className="grid h-full min-h-80 place-items-center text-ink-muted text-sm">
            Chargement de la vue 3D…
          </p>
        }
      >
        <WebGLViewer {...props} />
      </Suspense>
    </ViewportBoundary>
  );
}

/** Les actions sont aussi visibles dans la boundary, sans masquer la pile d’erreur. */
export function ViewportRecovery({ error, stack }: { error: Error; stack: string }) {
  return (
    <div role="alert" className="border border-danger p-3 text-sm">
      <p>{error.message}</p>
      {stack && (
        <details className="mt-2">
          <summary> Pile dépliable</summary>
          <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap font-mono text-xs">{stack}</pre>
        </details>
      )}
      <div className="mt-3 flex gap-2">
        <Button size="sm" onClick={() => location.reload()}>
          Recharger
        </Button>
        <Button size="sm" variant="ghost" asChild>
          <Link to="/">Retour accueil</Link>
        </Button>
      </div>
    </div>
  );
}
