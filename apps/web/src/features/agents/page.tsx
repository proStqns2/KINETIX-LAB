import { casesFor, findTemplate, TEMPLATES, type Workflow } from '@kinetix/agents-core';
import { Button } from '@kinetix/ui';
import { PenLine } from 'lucide-react';
import { Tabs } from 'radix-ui';
import { MEDIA } from '@/lib/media';
import { Link, useSearch } from '@/navigation';
import { Chat } from '@/shared/ai/chat';
import { PageBackdrop } from '@/shared/page-backdrop';
import { Diagram } from './diagram';
import { Evaluation } from './evaluation';
import { Webhook } from './webhook';

const TAB =
  'h-11 border-transparent border-b-2 px-3 text-ink-muted hover:text-ink data-[state=active]:border-accent data-[state=active]:font-medium data-[state=active]:text-ink';

export default function AgentsPage() {
  const { id } = useSearch({ from: '/agents' });
  const agent = findTemplate(id ?? '') ?? TEMPLATES[0];
  return (
    <div className="engineering-surface relative isolate flex flex-1 flex-col">
      <PageBackdrop image={MEDIA.agentsBackground} priority />
      <div className="relative z-10 grid flex-1 grid-cols-[minmax(0,1fr)] content-start lg:content-stretch lg:grid-cols-[19rem_minmax(0,1fr)]">
        <section aria-labelledby="agents" className="border-line p-4 max-lg:border-b sm:p-5 lg:border-r">
          <h1 id="agents" className="font-bold font-wide text-2xl">
            Agents IA
          </h1>
          <ul className="modeling-scroll mt-4 flex gap-1 max-lg:-mx-1 max-lg:overflow-x-auto max-lg:pb-1 lg:flex-col lg:overflow-y-auto">
            {TEMPLATES.map((t) => (
              <li key={t.id} className="max-lg:shrink-0">
                <Link
                  to="/agents"
                  search={{ id: t.id }}
                  aria-current={t.id === agent?.id ? 'true' : undefined}
                  className="block rounded-md px-3 py-2.5 hover:bg-elevated aria-[current=true]:bg-elevated"
                >
                  <span className="block font-medium">{t.name}</span>
                  <span className="mt-0.5 block text-ink-muted text-sm max-lg:hidden">{t.description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        {agent ? (
          <Agent key={agent.id} agent={agent} />
        ) : (
          <section role="status" className="flex flex-1 flex-col items-start gap-3 p-6">
            <h2 className="font-semibold text-xl">Aucun agent disponible</h2>
            <p className="max-w-xl text-ink-muted">
              Le catalogue local ne contient pas de workflow. Vous pouvez ouvrir l’éditeur de modélisation
              pour créer ou importer un workflow.
            </p>
            <Button asChild size="sm">
              <Link to="/system-design/modeling-agents">Ouvrir l’éditeur de workflows</Link>
            </Button>
          </section>
        )}
      </div>
    </div>
  );
}

function Agent({ agent }: { agent: Workflow }) {
  return (
    <div className="flex min-w-0 flex-col">
      <div className="engineering-reveal border-line border-b dot-grid">
        <div className="flex flex-wrap items-start justify-between gap-4 px-4 pt-4 sm:px-6">
          <div className="max-w-[40rem]">
            <h2 className="font-semibold text-xl">{agent.name}</h2>
            <p className="mt-1 text-ink-muted text-sm lg:hidden">{agent.description}</p>
          </div>
          <Button asChild size="sm">
            <Link to="/system-design/modeling-agents" search={{ id: agent.id }}>
              <PenLine size={16} aria-hidden="true" />
              Ouvrir dans l'éditeur
            </Link>
          </Button>
        </div>
        <Diagram workflow={agent} />
      </div>
      <Tabs.Root defaultValue="chat" className="flex flex-1 flex-col">
        <Tabs.List aria-label="Utiliser l'agent" className="flex border-line border-b px-2 sm:px-4">
          <Tabs.Trigger value="chat" className={TAB}>
            Discuter
          </Tabs.Trigger>
          {casesFor(agent).length > 0 && (
            <Tabs.Trigger value="eval" className={TAB}>
              Évaluer
            </Tabs.Trigger>
          )}
          <Tabs.Trigger value="webhook" className={TAB}>
            Webhook
          </Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="chat" className="flex flex-1 flex-col">
          <Chat agent={agent} />
        </Tabs.Content>
        <Tabs.Content value="eval" className="p-4 sm:p-6">
          <Evaluation agent={agent} />
        </Tabs.Content>
        <Tabs.Content value="webhook" className="p-4 sm:p-6">
          <Webhook agent={agent} />
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
