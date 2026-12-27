/**
 * Catalogue des fournisseurs gratuits compatibles OpenAI, d'après mnfst/awesome-free-llm-apis.
 * Seuls ceux qui acceptent une sortie JSON côté serveur sont retenus. L'ordre est celui de la cascade.
 * Une entrée n'est activée que si sa clé, son URL et son modèle sont tous résolus depuis l'environnement.
 */
export type ProviderKind = 'gemini' | 'openai';

export interface CatalogEntry {
  id: string;
  kind: ProviderKind;
  /** Noms de variables acceptés pour la clé, par ordre de préférence. */
  keyEnv: readonly string[];
  baseUrl?: string;
  /** Variable qui fournit l'URL quand elle n'est pas fixe (fournisseur auto-hébergé ou passerelle). */
  baseUrlEnv?: string;
  modelEnv: string;
  defaultModel?: string;
  supportsVision: boolean;
  supportsTools: boolean;
}

export const FREE_PROVIDERS: readonly CatalogEntry[] = [
  {
    id: 'gemini',
    kind: 'gemini',
    keyEnv: ['GEMINI_API_KEY', 'Gemini_Key'],
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    modelEnv: 'GEMINI_MODEL',
    defaultModel: 'gemini-4-hydrogen',
    supportsVision: true,
    supportsTools: true,
  },
  {
    id: 'arena',
    kind: 'openai',
    keyEnv: ['ARENA_API_KEY', 'Arena_Key'],
    baseUrlEnv: 'ARENA_BASE_URL',
    modelEnv: 'ARENA_MODEL',
    supportsVision: false,
    supportsTools: true,
  },
  {
    id: 'groq',
    kind: 'openai',
    keyEnv: ['GROQ_API_KEY'],
    baseUrl: 'https://api.groq.com/openai/v1',
    modelEnv: 'GROQ_MODEL',
    defaultModel: 'llama-3.3-70b-versatile',
    supportsVision: false,
    supportsTools: true,
  },
  {
    id: 'cerebras',
    kind: 'openai',
    keyEnv: ['CEREBRAS_API_KEY'],
    baseUrl: 'https://api.cerebras.ai/v1',
    modelEnv: 'CEREBRAS_MODEL',
    defaultModel: 'llama-3.3-70b',
    supportsVision: false,
    supportsTools: true,
  },
  {
    id: 'mistral',
    kind: 'openai',
    keyEnv: ['MISTRAL_API_KEY'],
    baseUrl: 'https://api.mistral.ai/v1',
    modelEnv: 'MISTRAL_MODEL',
    defaultModel: 'mistral-small-latest',
    supportsVision: true,
    supportsTools: true,
  },
  {
    id: 'github',
    kind: 'openai',
    keyEnv: ['GITHUB_MODELS_TOKEN'],
    baseUrl: 'https://models.github.ai/inference',
    modelEnv: 'GITHUB_MODELS_MODEL',
    defaultModel: 'openai/gpt-4o-mini',
    supportsVision: true,
    supportsTools: true,
  },
  {
    id: 'openrouter',
    kind: 'openai',
    keyEnv: ['OPENROUTER_API_KEY'],
    baseUrl: 'https://openrouter.ai/api/v1',
    // Les modèles gratuits d'OpenRouter changent souvent : le choix reste explicite.
    modelEnv: 'OPENROUTER_MODEL',
    supportsVision: false,
    supportsTools: true,
  },
  {
    id: 'compatible',
    kind: 'openai',
    keyEnv: ['OPENAI_COMPAT_API_KEY'],
    baseUrlEnv: 'OPENAI_COMPAT_BASE_URL',
    modelEnv: 'OPENAI_COMPAT_MODEL',
    supportsVision: true,
    supportsTools: true,
  },
];
