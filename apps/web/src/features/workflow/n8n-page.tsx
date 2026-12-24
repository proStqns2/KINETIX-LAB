import { N8N_TEMPLATES } from '@kinetix/agents-core';
import { Badge, Button } from '@kinetix/ui';
import { Link } from '@tanstack/react-router';
import { Download } from 'lucide-react';
import { download } from '@/lib/download';
import { useLab } from '@/store/lab';
import { ReferenceBadge, ReferenceLayout } from './reference';

const ISSUE = 'https://linear.app/core-projects/issue/COR-140/integrer-les-runtimes-n8n-et-newflow';

/** Structures créditées, avec des actions locales qui ne simulent pas leur exécution. */
export default function N8nPage() {
  const notify = useLab((state) => state.notify);
  return (
    <ReferenceLayout
      title="Modèles n8n"
      description="Consultez les structures importées, exportez leur version nettoyée ou ouvrez-les dans l’éditeur. Les services externes ne sont pas appelés."
      badges={
        <>
          <ReferenceBadge>Lecture seule</ReferenceBadge>
          <Badge tone="warn">Services tiers</Badge>
        </>
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-line border-y py-4">
        <p className="max-w-[42rem] text-ink-muted text-sm">
          Les paramètres, les identifiants et les notes des fichiers sources sont retirés. Vous pouvez
          examiner la structure, mais vous devez la configurer dans un runtime n8n séparé.
        </p>
        <Button asChild size="sm">
          <Link to="/system-design/modeling-agents">Ouvrir l’éditeur</Link>
        </Button>
      </div>

      <ul className="mt-6 space-y-4">
        {N8N_TEMPLATES.map((workflow) => (
          <li key={workflow.id} className="rounded-lg border border-line bg-surface p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2 className="font-semibold text-lg">{workflow.name}</h2>
              <Badge tone="neutral">{workflow.nodes.length} nœuds</Badge>
            </div>
            <p className="mt-2 text-ink-muted text-sm">{workflow.description}</p>
            <p className="mt-2 font-mono text-ink-muted text-xs">
              {workflow.edges.length} liaisons · structure KINETIX nettoyée
            </p>
            {workflow.credit && (
              <p className="mt-3 text-ink-muted text-xs">
                Structure reprise de{' '}
                <a
                  href={workflow.credit.source}
                  target="_blank"
                  rel="noreferrer"
                  className="underline underline-offset-4"
                >
                  {workflow.credit.author}
                </a>
                , licence du dépôt : {workflow.credit.license}.
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <Button asChild size="sm">
                <Link to="/system-design/modeling-agents" search={{ id: workflow.id }}>
                  Ouvrir dans l’éditeur
                </Link>
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  download(JSON.stringify(workflow, null, 2), `${workflow.id}.json`, 'application/json');
                  notify(`Structure « ${workflow.name} » exportée sans paramètres.`);
                }}
              >
                <Download size={16} aria-hidden="true" />
                Exporter la structure
              </Button>
            </div>
          </li>
        ))}
      </ul>

      <section aria-labelledby="n8n-execution" className="mt-8 border-line border-t pt-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="n8n-execution" className="font-semibold text-xl">
            Exécution réelle
          </h2>
          <Badge tone="warn">bientôt</Badge>
        </div>
        <p className="mt-2 max-w-[48rem] text-ink-muted text-sm">
          L’exécution des workflows n8n nécessite un runtime configuré côté serveur. Elle n’est pas
          implémentée ici ; suivez{' '}
          <a href={ISSUE} className="underline underline-offset-4">
            COR-140
          </a>
          {'.'}
        </p>
      </section>
    </ReferenceLayout>
  );
}
