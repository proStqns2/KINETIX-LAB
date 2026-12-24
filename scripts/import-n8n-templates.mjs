/**
 * Extrait la STRUCTURE (nœuds, positions, connexions) de quelques workflows
 * d'enescingoz/awesome-n8n-templates (CC BY 4.0). Paramètres et identifiants sont retirés.
 * Usage : node scripts/import-n8n-templates.mjs <chemin du dépôt cloné>
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2];
if (!root) throw new Error('Chemin du dépôt attendu.');
const PICKS = [
  ['meteo-et-wikipedia', 'OpenAI_and_LLMs/AI Agent with Ollama for current weather and wiki.json'],
  ['base-de-connaissances-notion', 'Notion/Notion knowledge base AI assistant.json'],
  ['relais-humain', 'OpenAI_and_LLMs/Ask a human for help when the AI doesn_t know the answer.json'],
];
for (const [id, file] of PICKS) {
  const w = JSON.parse(readFileSync(join(root, file), 'utf8'));
  const nodes = w.nodes
    .filter((n) => !n.type.endsWith('stickyNote'))
    .map(({ name, type, position }) => ({ name, type, position }));
  const connections = Object.fromEntries(
    Object.entries(w.connections).map(([from, outs]) => [
      from,
      Object.fromEntries(
        Object.entries(outs).map(([type, ports]) => [
          type,
          ports.map((p) => (p ?? []).map(({ node }) => ({ node }))),
        ]),
      ),
    ]),
  );
  const out = {
    name: w.name ?? file.split('/').pop().replace('.json', ''),
    source: file,
    nodes,
    connections,
  };
  writeFileSync(join('packages/agents-core/src/n8n', `${id}.n8n.json`), `${JSON.stringify(out, null, 1)}\n`);
  console.log(id, nodes.length, out.name);
}
