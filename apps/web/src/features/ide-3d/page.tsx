import { Badge, Button } from '@kinetix/ui';
import { Link, useRouterState } from '@tanstack/react-router';
import { Play, RotateCcw, Upload } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { download } from '@/lib/download';
import { DEFAULT_MODEL, modelCode, modelStats, parseCadModel } from '@/shared/cad/model';
import { CAD_PRESETS, type CadPreset } from '@/shared/cad/presets';
import { parseScadModel } from '@/shared/cad/scad';
import { OPENSCAD_EXAMPLE, OPENSCAD_REFERENCE } from '@/shared/cad/scad-examples';
import { useCad } from '@/shared/cad/store';
import { CadViewport } from '@/shared/cad/viewport';
import { useReducedMotion } from '@/shared/use-reduced-motion';

const CodeEditor = lazy(() => import('./code-editor').then((module) => ({ default: module.CodeEditor })));

type EditorLanguage = 'json' | 'scad';

const parseSource = (source: string, language: EditorLanguage) =>
  language === 'scad' ? parseScadModel(source) : parseCadModel(JSON.parse(source));

export default function IdePage() {
  const openCad = useRouterState({ select: (state) => state.location.pathname === '/opencad' });
  const model = useCad((state) => state.model);
  const selectedId = useCad((state) => state.selectedId);
  const select = useCad((state) => state.select);
  const setModel = useCad((state) => state.setModel);
  const [language, setLanguage] = useState<EditorLanguage>(openCad ? 'scad' : 'json');
  const [codes, setCodes] = useState(() => ({ json: modelCode(model), scad: OPENSCAD_EXAMPLE }));
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [wireframe, setWireframe] = useState(false);
  const [runKey, setRunKey] = useState(0);
  const sourceFile = useRef<HTMLInputElement>(null);
  const reducedMotion = useReducedMotion();
  const code = codes[language];
  const setCode = (value: string) => setCodes((current) => ({ ...current, [language]: value }));

  const parse = () => parseSource(code, language);

  const run = () => {
    try {
      const parsed = parse();
      setModel(parsed);
      setRunKey((value) => value + 1);
      setError(null);
      setNotice(`${parsed.parts.length} pièces validées et affichées.`);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      setError(message);
      setNotice(null);
    }
  };
  const importSource = async (fileChosen: File | undefined) => {
    if (!fileChosen) return;
    const nextLanguage: EditorLanguage = fileChosen.name.toLowerCase().endsWith('.scad') ? 'scad' : 'json';
    const source = await fileChosen.text();
    // Le source reste visible même si son sous-ensemble est refusé, afin de pouvoir le corriger.
    setCodes((current) => ({ ...current, [nextLanguage]: source }));
    setLanguage(nextLanguage);
    try {
      const parsed = parseSource(source, nextLanguage);
      setModel(parsed);
      setRunKey((value) => value + 1);
      setError(null);
      setNotice(
        `${fileChosen.name} importé et exécuté : ${parsed.parts.length} pièces validées et affichées.`,
      );
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      setError(`Exécution refusée pour ${fileChosen.name} : ${message}`);
      setNotice(null);
    } finally {
      if (sourceFile.current) sourceFile.current.value = '';
    }
  };
  const loadPreset = (preset: CadPreset) => {
    setLanguage('scad');
    setCodes((current) => ({ ...current, scad: preset.source }));
    try {
      const parsed = parseScadModel(preset.source);
      setModel(parsed);
      setRunKey((value) => value + 1);
      setError(null);
      setNotice(`${preset.name} exécuté : ${parsed.parts.length} pièces validées et affichées.`);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      setError(`Preset ${preset.name} refusé : ${message}`);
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

  useEffect(() => {
    if (!openCad) return;
    try {
      const parsed = parseScadModel(OPENSCAD_EXAMPLE);
      setModel(parsed);
      setRunKey((value) => value + 1);
      setError(null);
      setNotice(`Source OpenCAD exécuté : ${parsed.parts.length} pièces validées et affichées.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  }, [openCad, setModel]);

  return (
    <div className="engineering-surface flex flex-col">
      <header className="engineering-reveal border-line border-b px-4 py-5 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Badge tone="ok">{openCad ? 'OpenCAD · source local' : 'IDE local · workers Monaco'}</Badge>
            <h1 className="mt-3 font-bold font-wide text-3xl">
              {openCad ? 'OpenCAD · du source au modèle' : 'IDE 3D · du code au modèle'}
            </h1>
            <p className="mt-2 max-w-2xl text-ink-muted">
              {openCad
                ? 'Importez un fichier .scad ou .json : le source est chargé dans l’éditeur et exécuté dans le sous-ensemble sûr OpenSCAD.'
                : 'Modifiez le JSON des pièces ou un sous-ensemble sûr d’OpenSCAD, validez-le, puis affichez le résultat. Aucun code arbitraire n’est exécuté.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" asChild>
              <Link to="/cad-3d">Ouvrir la CAO</Link>
            </Button>
            <Button size="sm" variant="ghost" asChild>
              <Link to={openCad ? '/ide-3d' : '/opencad'}>
                {openCad ? 'Ouvrir l’IDE 3D' : 'Page OpenCAD'}
              </Link>
            </Button>
            <Button size="sm" variant="ghost" onClick={() => sourceFile.current?.click()}>
              <Upload size={16} aria-hidden="true" /> Importer le source
            </Button>
            <input
              ref={sourceFile}
              type="file"
              accept=".scad,.json,text/plain,application/json"
              className="hidden"
              aria-label="Importer un source OpenCAD"
              onChange={(event) => void importSource(event.currentTarget.files?.[0])}
            />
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

      {openCad && (
        <section
          aria-labelledby="cad-presets-title"
          className="border-line border-b bg-sunken/40 px-4 py-4 sm:px-6"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="cad-presets-title" className="font-semibold text-sm uppercase tracking-wide">
                Bibliothèque mécanique · sources adaptables
              </h2>
              <p className="mt-1 text-ink-muted text-xs">
                Chargez un preset, modifiez son source, puis exécutez-le dans le viewport 3D.
              </p>
            </div>
            <Badge tone="neutral">CC0 · Apache-2.0 · original</Badge>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {CAD_PRESETS.map((preset) => (
              <Button
                key={preset.id}
                size="sm"
                variant="ghost"
                onClick={() => loadPreset(preset)}
                title={preset.description}
              >
                {preset.name}
              </Button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-ink-muted text-xs">
            {CAD_PRESETS.filter((preset) => 'reference' in preset).map((preset) => (
              <a key={preset.id} className="underline" href={preset.reference}>
                {preset.name} · {preset.license}
              </a>
            ))}
          </div>
        </section>
      )}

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
              <p className="mt-2 break-words text-ink-muted text-xs">
                Référence :{' '}
                <a className="text-accent-ink underline" href={OPENSCAD_REFERENCE.source}>
                  exemple OpenSCAD CC0
                </a>{' '}
                · {OPENSCAD_REFERENCE.license}.{' '}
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
            <CadViewport
              model={model}
              selectedId={selectedId}
              onSelect={select}
              wireframe={wireframe}
              exploded={false}
              autoRotate={false}
              reducedMotion={reducedMotion}
              resetKey={runKey}
            />
          </div>
          <p className="mt-3 text-ink-muted text-sm">
            La scène est locale et persistée avec votre modèle CAO.
          </p>
        </section>
      </div>
    </div>
  );
}
