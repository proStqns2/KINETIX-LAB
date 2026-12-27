import { Badge, Button } from '@kinetix/ui';
import { Play, RotateCcw, Upload } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Group, Panel, Separator } from 'react-resizable-panels';
import { download } from '@/lib/download';
import { Link, useRouterState } from '@/navigation';
import { toGltf, toObj, toStl } from '@/shared/cad/geometry';
import { DEFAULT_MODEL, modelCode, modelStats, parseCadModel } from '@/shared/cad/model';
import { type BracketParameters, bracketSource, DEFAULT_BRACKET_PARAMETERS } from '@/shared/cad/parametric';
import { CAD_PRESETS, type CadPreset } from '@/shared/cad/presets';
import { buildScadModel } from '@/shared/cad/scad';
import { OPENSCAD_EXAMPLE, OPENSCAD_REFERENCE } from '@/shared/cad/scad-examples';
import { useCad } from '@/shared/cad/store';
import { CadViewport } from '@/shared/cad/viewport';
import { useReducedMotion } from '@/shared/use-reduced-motion';
import { ParametricPanel } from './parametric-panel';
import { PresetGallery } from './preset-gallery';

const CodeEditor = lazy(() => import('./code-editor').then((module) => ({ default: module.CodeEditor })));

type EditorLanguage = 'json' | 'scad';

const DESKTOP_QUERY = '(min-width: 1024px)';

function useDesktopWorkspace() {
  const [desktop, setDesktop] = useState(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia(DESKTOP_QUERY).matches,
  );

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia(DESKTOP_QUERY);
    const update = () => setDesktop(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  return desktop;
}

/** Les scripts à booléens passent par le noyau CSG (WASM), d’où l’API asynchrone. */
const parseSource = async (source: string, language: EditorLanguage) =>
  language === 'scad' ? buildScadModel(source) : parseCadModel(JSON.parse(source));

export default function IdePage() {
  const openCad = useRouterState({ select: (state) => state.location.pathname === '/opencad' });
  const desktopWorkspace = useDesktopWorkspace();
  const model = useCad((state) => state.model);
  const selectedId = useCad((state) => state.selectedId);
  const select = useCad((state) => state.select);
  const setModel = useCad((state) => state.setModel);
  const [language, setLanguage] = useState<EditorLanguage>(openCad ? 'scad' : 'json');
  const [runExampleOnMount] = useState(
    () => typeof localStorage === 'undefined' || localStorage.getItem('kinetix-cad-model') === null,
  );
  const [codes, setCodes] = useState(() => ({ json: modelCode(model), scad: OPENSCAD_EXAMPLE }));
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [wireframe, setWireframe] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [bracketParameters, setBracketParameters] = useState<BracketParameters>(DEFAULT_BRACKET_PARAMETERS);
  const [runKey, setRunKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [viewResetKey, setViewResetKey] = useState(0);
  const sourceFile = useRef<HTMLInputElement>(null);
  const reducedMotion = useReducedMotion();
  const code = codes[language];
  const setCode = (value: string) => setCodes((current) => ({ ...current, [language]: value }));

  const parse = () => parseSource(code, language);

  const run = async () => {
    setBusy(language === 'scad' && /\b(difference|intersection|hull)\b/.test(code));
    try {
      const parsed = await parse();
      setModel(parsed);
      setRunKey((value) => value + 1);
      setError(null);
      setNotice(`${parsed.parts.length} pièces validées et affichées.`);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      setError(message);
      setNotice(null);
    } finally {
      setBusy(false);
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
      const parsed = await parseSource(source, nextLanguage);
      setModel(parsed);
      setRunKey((value) => value + 1);
      setActivePreset(null);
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

  const loadPreset = async (preset: CadPreset) => {
    setLanguage('scad');
    setCodes((current) => ({ ...current, scad: preset.source }));
    setActivePreset(preset.id);
    try {
      const parsed = await buildScadModel(preset.source);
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

  const applyBracket = async () => {
    try {
      const source = bracketSource(bracketParameters);
      const parsed = await buildScadModel(source);
      setLanguage('scad');
      setCodes((current) => ({ ...current, scad: source }));
      setModel(parsed);
      setActivePreset(null);
      setRunKey((value) => value + 1);
      setError(null);
      setNotice(
        `Bâti généré : ${parsed.parts.length} pièces · ${bracketParameters.width} × ${bracketParameters.height} × ${bracketParameters.depth} mm.`,
      );
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      setError(`Génération du bâti refusée : ${message}`);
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

  const exportCode = async () => {
    try {
      await parse();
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

  const exportMesh = (format: 'stl' | 'obj' | 'gltf') => {
    try {
      const canonical = parseCadModel(model);
      const stem = canonical.name.replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-|-$/g, '') || 'modele-3d';
      if (format === 'stl') download(toStl(canonical, exploded), `${stem}.stl`, 'model/stl');
      if (format === 'obj') download(toObj(canonical, exploded), `${stem}.obj`, 'text/plain');
      if (format === 'gltf') download(toGltf(canonical, exploded), `${stem}.gltf`, 'model/gltf+json');
      setError(null);
      setNotice(`Maillage ${format.toUpperCase()} exporté depuis le modèle affiché.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      setNotice(null);
    }
  };

  const changeLanguage = (next: EditorLanguage) => {
    setLanguage(next);
    setError(null);
    setNotice(null);
  };
  const stats = modelStats(model);

  useEffect(() => {
    if (!openCad || !runExampleOnMount) return;
    let cancelled = false;
    buildScadModel(OPENSCAD_EXAMPLE)
      .then((parsedModel) => {
        if (cancelled) return;
        setModel(parsedModel);
        setRunKey((value) => value + 1);
        setError(null);
        setNotice(`Source OpenCAD exécuté : ${parsedModel.parts.length} pièces validées et affichées.`);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setError(cause instanceof Error ? cause.message : String(cause));
      });
    return () => {
      cancelled = true;
    };
  }, [openCad, runExampleOnMount, setModel]);

  const editorSection = (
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
            {busy
              ? 'Noyau de solides : évaluation des opérations booléennes…'
              : (notice ?? 'Le code n’est pas exécuté tant que vous cliquez sur Exécuter.')}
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
  );

  const previewSection = (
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
        <Button size="sm" variant="ghost" onClick={() => setViewResetKey((value) => value + 1)}>
          <RotateCcw size={15} aria-hidden="true" /> Recentrer
        </Button>
      </div>
      <fieldset className="mb-3 flex flex-wrap gap-2 border-0 p-0" aria-label="Affichage 3D">
        <Button
          size="sm"
          variant={wireframe ? 'primary' : 'secondary'}
          aria-pressed={wireframe}
          onClick={() => setWireframe((value) => !value)}
        >
          Fil de fer
        </Button>
        <Button
          size="sm"
          variant={exploded ? 'primary' : 'secondary'}
          aria-pressed={exploded}
          onClick={() => setExploded((value) => !value)}
        >
          Éclaté
        </Button>
        <Button
          size="sm"
          variant={autoRotate ? 'primary' : 'secondary'}
          aria-pressed={autoRotate}
          onClick={() => setAutoRotate((value) => !value)}
        >
          Rotation auto
        </Button>
        <Button
          size="sm"
          variant={showGrid ? 'primary' : 'secondary'}
          aria-pressed={showGrid}
          onClick={() => setShowGrid((value) => !value)}
        >
          Grille
        </Button>
      </fieldset>
      <div className="h-[28rem] min-h-80 flex-1 lg:h-[32rem]">
        <CadViewport
          model={model}
          selectedId={selectedId}
          onSelect={select}
          wireframe={wireframe}
          exploded={exploded}
          autoRotate={autoRotate}
          reducedMotion={reducedMotion}
          resetKey={runKey + viewResetKey}
          showGrid={showGrid}
        />
      </div>
      <p className="mt-3 text-ink-muted text-sm">
        La scène est locale et persistée avec votre modèle CAO. Glissez pour orbiter, molette pour zoomer.
      </p>
    </section>
  );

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
            <fieldset className="flex flex-wrap gap-1 border-0 p-0" aria-label="Exports de maillage 3D">
              <Button size="sm" variant="ghost" onClick={() => exportMesh('stl')}>
                Exporter STL
              </Button>
              <Button size="sm" variant="ghost" onClick={() => exportMesh('obj')}>
                Exporter OBJ
              </Button>
              <Button size="sm" variant="ghost" onClick={() => exportMesh('gltf')}>
                Exporter glTF
              </Button>
            </fieldset>
            <Button size="sm" variant="primary" onClick={run}>
              <Play size={16} aria-hidden="true" /> Exécuter
            </Button>
          </div>
        </div>
      </header>

      {!openCad && (
        <section
          aria-labelledby="source-library-title"
          className="border-line border-b bg-sunken/40 px-4 py-4 sm:px-6"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="source-library-title" className="font-semibold text-sm uppercase tracking-wide">
                Bibliothèque de modeling par code
              </h2>
              <p className="mt-1 text-ink-muted text-xs">
                Three.js pour la vue · OpenSCAD sûr pour le source · exports STL, OBJ et glTF.
              </p>
            </div>
            <Badge tone="neutral">Sources locales</Badge>
          </div>
          <PresetGallery presets={CAD_PRESETS} activeId={activePreset} onSelect={loadPreset} />
        </section>
      )}

      {openCad && (
        <section
          aria-labelledby="cad-presets-title"
          className="border-line border-b bg-sunken/40 px-4 py-4 sm:px-6"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="cad-presets-title" className="font-semibold text-sm uppercase tracking-wide">
                Galerie mécanique · sources adaptables
              </h2>
              <p className="mt-1 text-ink-muted text-xs">
                Choisissez une miniature pour charger son source, ou construisez un bâti avec le générateur
                paramétrique.
              </p>
            </div>
            <Badge tone="neutral">CC0 · Apache-2.0 · original</Badge>
          </div>
          <PresetGallery presets={CAD_PRESETS} activeId={activePreset} onSelect={loadPreset} />
          <div className="mt-4">
            <ParametricPanel
              parameters={bracketParameters}
              onChange={setBracketParameters}
              onApply={applyBracket}
            />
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

      {desktopWorkspace ? (
        <Group
          id="opencad-workspace"
          orientation="horizontal"
          role="toolbar"
          aria-label="Atelier OpenCAD · éditeur et aperçu 3D"
          className="min-h-[36rem] flex-1"
          defaultLayout={{ editor: 55, preview: 45 }}
        >
          <Panel id="editor" defaultSize="55%" minSize="30%" className="min-w-0">
            {editorSection}
          </Panel>
          <Separator
            id="workspace-separator"
            className="w-1 shrink-0 cursor-col-resize bg-line-strong transition-colors hover:bg-accent focus-visible:bg-accent"
            aria-label="Redimensionner l’éditeur et l’aperçu"
          />
          <Panel id="preview" defaultSize="45%" minSize="30%" className="min-w-0">
            {previewSection}
          </Panel>
        </Group>
      ) : (
        <div className="grid flex-1 lg:grid-cols-2">
          {editorSection}
          {previewSection}
        </div>
      )}
    </div>
  );
}
