import { importN8n } from '../import-n8n';
import type { Workflow } from '../schema';
import notion from './base-de-connaissances-notion.n8n.json';
import weather from './meteo-et-wikipedia.n8n.json';
import human from './relais-humain.n8n.json';

const SOURCE = 'https://github.com/enescingoz/awesome-n8n-templates';

const entry = (id: string, name: string, description: string, json: { source: string }): Workflow => ({
  ...importN8n(json),
  id,
  name,
  description,
  credit: {
    author: 'Enes Cingoz, awesome-n8n-templates',
    source: `${SOURCE}/blob/main/${encodeURI(json.source)}`,
    license: 'CC BY 4.0',
  },
});

/** Structures à étudier : ces flux appellent des services tiers et ne s'exécutent pas ici. */
export const N8N_TEMPLATES: readonly Workflow[] = [
  entry(
    'meteo-et-wikipedia',
    'Météo et Wikipédia (Ollama)',
    'Un agent, un modèle local et deux outils web.',
    weather,
  ),
  entry(
    'base-de-connaissances-notion',
    'Assistant de base de connaissances Notion',
    'Un agent qui interroge une base Notion avant de répondre.',
    notion,
  ),
  entry(
    'relais-humain',
    'Relais vers un humain',
    "L'agent passe la main à une personne quand il ne sait pas répondre.",
    human,
  ),
];
