import * as monaco from 'monaco-editor/editor/editor.api.js';
import 'monaco-editor/editor/browser/coreCommands.js';
import 'monaco-editor/editor/contrib/clipboard/browser/clipboard.js';
// Ces deux contributions enregistrent les caches de services attendus par le cœur de
// l'éditeur. Sans elles, `monaco.editor.create` journalise « depends on UNKNOWN service
// ICodeLensCache / IInlayHintsCache » à chaque (re)création de l'éditeur.
import 'monaco-editor/editor/contrib/codelens/browser/codeLensCache.js';
import 'monaco-editor/editor/contrib/inlayHints/browser/inlayHintsController.js';
import 'monaco-editor/languages/features/json/register.js';
import { useEffect, useRef } from 'react';

self.MonacoEnvironment = {
  getWorker: (_workerId: string, label: string) => {
    if (label === 'json') {
      return new Worker(new URL('monaco-editor/languages/features/json/json.worker', import.meta.url), {
        type: 'module',
      });
    }
    return new Worker(new URL('monaco-editor/editor/editor.worker', import.meta.url), {
      type: 'module',
    });
  },
};

monaco.editor.defineTheme('kinetix-dark', {
  base: 'vs-dark',
  inherit: true,
  rules: [],
  colors: {
    'editor.background': '#0b1220',
    'editor.foreground': '#e2e8f0',
    'editorLineNumber.foreground': '#94a3b8',
    'editor.lineHighlightBackground': '#111c2e',
  },
});

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: 'json' | 'scad';
}

/** Monaco est chargé seulement avec la route IDE ; les workers ne passent pas par un CDN. */
export function CodeEditor({ value, onChange, language }: CodeEditorProps) {
  const container = useRef<HTMLDivElement>(null);
  const editor = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const initialValue = useRef(value);
  const initialLanguage = useRef(language);
  const change = useRef(onChange);
  change.current = onChange;

  useEffect(() => {
    if (!container.current) return;
    const instance = monaco.editor.create(container.current, {
      value: initialValue.current,
      language: initialLanguage.current === 'scad' ? 'plaintext' : 'json',
      theme: 'kinetix-dark',
      automaticLayout: true,
      ariaLabel: initialLanguage.current === 'scad' ? 'Code OpenSCAD du modèle 3D' : 'Code JSON du modèle 3D',
      fontSize: 13,
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      tabSize: 2,
      insertSpaces: true,
      wordWrap: 'on',
    });
    editor.current = instance;
    const subscription = instance.onDidChangeModelContent(() => change.current(instance.getValue()));
    return () => {
      subscription.dispose();
      instance.dispose();
      editor.current = null;
    };
    // L’instance est créée une seule fois ; les valeurs suivantes sont synchronisées ci-dessous.
  }, []);

  useEffect(() => {
    const instance = editor.current;
    if (instance && instance.getValue() !== value) instance.setValue(value);
  }, [value]);

  useEffect(() => {
    const model = editor.current?.getModel();
    if (model) monaco.editor.setModelLanguage(model, language === 'scad' ? 'plaintext' : 'json');
  }, [language]);

  return (
    <div
      ref={container}
      className="h-full min-h-96 w-full overflow-hidden rounded-lg border border-line-strong"
    />
  );
}
