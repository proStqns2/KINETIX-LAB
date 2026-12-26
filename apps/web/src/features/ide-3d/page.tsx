import { Badge, Button } from '@kinetix/ui';
import { Link } from '@tanstack/react-router';
import { Play, RotateCcw } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { download } from '@/lib/download';
import { DEFAULT_MODEL, modelCode, modelStats, parseCadModel } from '@/shared/cad/model';
import { parseScadModel } from '@/shared/cad/scad';
import { OPENSCAD_EXAMPLE, OPENSCAD_REFERENCE } from '@/shared/cad/scad-examples';
import { useCad } from '@/shared/cad/store';
import { useReducedMotion } from '@/shared/use-reduced-motion';

const CadViewer = lazy(() => import('@/shared/cad/viewer').then((module) => ({ default: module.CadViewer })));
const CodeEditor = lazy(() => import('./code-editor').then((module) => ({ default: module.CodeEditor })));

type EditorLanguage = 'json' | 'scad';

export default function IdePage() {
  const model = useCad((state) => state.model);
  const selectedId = useCad((state) => state.selectedId);
  const select = useCad((state) => state.select);
  const setModel = useCad((state) => state.setModel);
  const [language, setLanguage] = useState<EditorLanguage>('json');
  const [codes, setCodes] = useState(() => ({ json: modelCode(model), scad: OPENSCAD_EXAMPLE }));
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [wireframe, setWireframe] = useState(false);
  const reducedMotion = useReducedMotion();
  const code = codes[language];
  const setCode = (value: string) => setCodes((current) => ({ ...current, [language]: value }));

  const parse = () => (language === 'scad' ? parseScadModel(code) : parseCadModel(JSON.parse(code)));

  const run = () => {
    try {
      const parsed = parse();
      setModel(parsed);
      setError(null);
      setNotice(`${parsed.parts.length} pièces validées et affichées.`);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      setError(message);
      setNotice(null);
    }
  };
  const format = () => {
    if (language === 'scad') {
      setError('Le formatage OpenSCAD n’est pas disponible ; cliquez sur Exécuter pour valider le script.');
      return;
    }
    try {
      const parsed = parseCadModel(JSON.parse(code));
      setCode(modelCode(parsed));
      setError(null);
      setNotice('JSON formaté. Exécutez pour l’appliquer à la scène.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  };
  const exportCode = () => {
    try {
      parse();
      if (language === 'scad') {
        download(code, 'modele-3d.scad', 'text/plain');
        setNotice('Script OpenSCAD exporté.');
        return;
      }
      const parsed = parseCadModel(JSON.parse(code));
      download(modelCode(parsed), 'modele-3d.json', 'application/json');
      setNotice('Code JSON exporté.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  };
  const changeLanguage = (next: EditorLanguage) => {
    setLanguage(next);
    setError(null);
    setNotice(null);
  };
  const stats = modelStats(model);

  return (
    <div className="flex flex-col">
      <header className="border-line border-b px-4 py-5 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Badge tone="ok">IDE local · workers Monaco</Badge>
            <h1 className="mt-3 font-bold font-wide text-3xl">IDE 3D · du code au modèle</h1>
            <p className="mt-2 max-w-2xl text-ink-muted">
              Modifiez le JSON des pièces ou un sous-ensemble sûr d’OpenSCAD, validez-le, puis affichez le
              résultat. Aucun code arbitraire n’est exécuté.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" asChild>
              <Link to="/cad-3d">Ouvrir la CAO</Link>
            </Button>
            <fieldset className="flex gap-1 border-0 p-0" aria-label="Langage du modèle">
              <Button
                size="sm"
                variant={language === 'json' ? 'primary' : 'ghost'}
                aria-pressed={language === 'json'}
                onClick={() => changeLanguage('json')}
              >
                JSON
              </Button>
              <Button
                size="sm"
                variant={language === 'scad' ? 'primary' : 'ghost'}
                aria-pressed={language === 'scad'}
                onClick={() => changeLanguage('scad')}
              >
                OpenSCAD
              </Button>
            </fieldset>
            <Button size="sm" variant="ghost" disabled={language === 'scad'} onClick={format}>
              Formater
            </Button>
            <Button size="sm" variant="ghost" onClick={exportCode}>
              Exporter
            </Button>
            <Button size="sm" variant="primary" onClick={run}>
              <Play size={16} aria-hidden="true" /> Exécuter
            </Button>
          </div>
        </div>
      </header>

      <div className="grid flex-1 lg:grid-cols-2">
        <section
          aria-labelledby="code-title"
          className="flex min-w-0 flex-col border-line border-b p-4 lg:border-r lg:border-b-0"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="code-title" className="font-semibold text-lg">
                {language === 'scad' ? 'Script OpenSCAD' : 'Modèle JSON'}
              </h2>
              <p className="text-ink-muted text-xs">
                {language === 'scad'
                  ? 'Sous-ensemble sûr · primitives, transformations, couleurs et union'
                  : 'Validation stricte · 60 pièces maximum'}
              </p>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setCode(language === 'scad' ? OPENSCAD_EXAMPLE : modelCode(DEFAULT_MODEL))}
            >
              <RotateCcw size={15} aria-hidden="true" />
              {language === 'scad' ? 'Charger l’exemple CC0' : 'Charger la démo'}
            </Button>
          </div>
          <div className="h-[32rem] min-h-96 flex-1">
            <Suspense
              fallback={
                <p role="status" className="grid h-full min-h-96 place-items-center text-ink-muted text-sm">
                  Chargement de l’éditeur Monaco…
                </p>
              }
            >
              <CodeEditor value={code} onChange={setCode} language={language} />
            </Suspense>
          </div>
          <div className="mt-3" aria-live="polite">
            {error ? (
              <p role="alert" className="text-danger text-sm">
                {error}
              </p>
            ) : (
              <p className="text-ink-muted text-sm">
                {notice ?? 'Le code n’est pas exécuté tant que vous cliquez sur Exécuter.'}
              </p>
            )}
            {language === 'scad' && (
              <p className="mt-2 text-ink-muted text-xs">
                Référence : {OPENSCAD_REFERENCE.source} · {OPENSCAD_REFERENCE.license}.{' '}
                <a className="text-accent-ink underline" href="/cad-references/README.md">
                  Sources et licences
                </a>
              </p>
            )}
          </div>
        </section>

        <section aria-labelledby="preview-title" className="flex min-h-0 flex-col p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="preview-title" className="font-semibold text-lg">
                Aperçu de la scène
              </h2>
              <p className="text-ink-muted text-xs">
                {model.name} · {stats.parts} pièces · {stats.vertices} sommets
              </p>
            </div>
            <Button
              size="sm"
              variant={wireframe ? 'primary' : 'secondary'}
              aria-pressed={wireframe}
              onClick={() => setWireframe((value) => !value)}
            >
              Fil de fer
            </Button>
          </div>
          <div className="h-[28rem] min-h-80 flex-1 lg:h-[32rem]">
            <Suspense
              fallback={
                <p role="status" className="grid h-full min-h-80 place-items-center text-ink-muted text-sm">
                  Chargement de la vue 3D…
                </p>
              }
            >
              <CadViewer
                model={model}
                selectedId={selectedId}
                onSelect={select}
                wireframe={wireframe}
                autoRotate={false}
                reducedMotion={reducedMotion}
                resetKey={0}
              />
            </Suspense>
          </div>
          <p className="mt-3 text-ink-muted text-sm">
            La scène est locale et persistée avec votre modèle CAO.
          </p>
        </section>
      </div>
    </div>
  );
}
