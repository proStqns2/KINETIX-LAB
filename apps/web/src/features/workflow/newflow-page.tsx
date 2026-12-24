import { importN8n, isN8nWorkflow, type Workflow } from '@kinetix/agents-core';
import { Badge, Button } from '@kinetix/ui';
import { useNavigate } from '@tanstack/react-router';
import { Upload } from 'lucide-react';
import { type ChangeEvent, useRef, useState } from 'react';
import { useLab } from '@/store/lab';
import { ReferenceBadge, ReferenceLayout } from './reference';

const MAX_IMPORT = 1_000_000;
const ISSUE = 'https://linear.app/core-projects/issue/COR-140/integrer-les-runtimes-n8n-et-newflow';
const SOURCE = 'https://github.com/TocharianOU/newflow';

/** Import local d'une structure compatible, jamais d'exécution d'un service NewFlow. */
export default function NewflowPage() {
  const [preview, setPreview] = useState<Workflow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const setWorkflow = useLab((state) => state.setWorkflow);
  const notify = useLab((state) => state.notify);
  const navigate = useNavigate();

  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const chosen = event.target.files?.[0];
    event.target.value = '';
    if (!chosen) return;
    try {
      if (chosen.size > MAX_IMPORT) throw new Error('le fichier dépasse 1 Mo.');
      const json: unknown = JSON.parse(await chosen.text());
      if (!isN8nWorkflow(json)) throw new Error("ce fichier n'est pas un workflow n8n compatible.");
      const next = importN8n(json);
      if (next.nodes.length === 0) throw new Error('le fichier ne contient aucun nœud exploitable.');
      setPreview(next);
      setError(null);
    } catch (cause) {
      setPreview(null);
      setError(
        cause instanceof SyntaxError ? 'le fichier n’est pas du JSON valide.' : (cause as Error).message,
      );
    }
  };

  const open = () => {
    if (!preview) return;
    setWorkflow(preview);
    notify(`Structure « ${preview.name} » importée en lecture seule.`);
    void navigate({ to: '/system-design/modeling-agents', search: {} });
  };

  return (
    <ReferenceLayout
      title="NewFlow"
      description="Importez localement une structure JSON compatible avec n8n. Aucun code ou média NewFlow n’est copié, et aucun workflow externe n’est exécuté."
      badges={
        <>
          <Badge tone="warn">bientôt</Badge>
          <ReferenceBadge>Non vérifié</ReferenceBadge>
        </>
      }
    >
      <section aria-labelledby="newflow-import" className="border-line border-y py-5">
        <h2 id="newflow-import" className="font-semibold text-xl">
          Importer une structure compatible
        </h2>
        <p className="mt-2 max-w-[48rem] text-ink-muted text-sm">
          Le fichier doit respecter le format n8n. Les paramètres sont supprimés avant l’import ; les nœuds
          deviennent des services tiers en lecture seule dans KINETIX LAB.
        </p>
        <Button className="mt-4" size="sm" onClick={() => file.current?.click()}>
          <Upload size={16} aria-hidden="true" />
          Choisir un fichier JSON
        </Button>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          aria-label="Fichier de workflow compatible"
          className="hidden"
          onChange={importFile}
        />
        {error && (
          <p role="alert" className="mt-3 text-danger text-sm">
            Import refusé : {error}
          </p>
        )}
        {preview && (
          <div role="status" className="mt-4 rounded-md border border-line-strong p-3">
            <p className="text-sm">
              {preview.name} : {preview.nodes.length} nœud{preview.nodes.length > 1 ? 's' : ''},{' '}
              {preview.edges.length} liaison{preview.edges.length > 1 ? 's' : ''}.
            </p>
            <Button className="mt-3" size="sm" onClick={open}>
              Ouvrir dans l’éditeur
            </Button>
          </div>
        )}
      </section>

      <section aria-labelledby="newflow-license" className="mt-8">
        <h2 id="newflow-license" className="font-semibold text-xl">
          Licence et limites
        </h2>
        <p className="mt-2 max-w-[48rem] text-ink-muted text-sm">
          Le{' '}
          <a href={SOURCE} target="_blank" rel="noreferrer" className="underline underline-offset-4">
            dépôt NewFlow
          </a>{' '}
          est sous Sustainable Use License. Son code et ses images ne sont pas repris sans autorisation écrite
          et revue de licence. L’intégration du runtime reste suivie dans{' '}
          <a href={ISSUE} className="underline underline-offset-4">
            COR-140
          </a>
          {'.'}
        </p>
      </section>
    </ReferenceLayout>
  );
}
