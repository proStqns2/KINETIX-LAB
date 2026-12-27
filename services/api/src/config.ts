import { type CatalogEntry, FREE_PROVIDERS, type ProviderKind } from './free-providers';

export interface ProviderConfig {
  id: string;
  kind: ProviderKind;
  baseUrl: string;
  apiKey: string;
  model: string;
  supportsVision: boolean;
  supportsTools: boolean;
}

/** Fournisseur dont une clé est présente mais dont la configuration est incomplète. */
export interface IncompleteProvider {
  id: string;
  missing: string[];
}

export interface ApiConfig {
  /** Fournisseurs configurés, par ordre de préférence. */
  providers: ProviderConfig[];
  incomplete: IncompleteProvider[];
  timeoutMs: number;
  /** Premier essai + une seule auto-correction ciblée avec l'erreur Zod exacte. */
  maxAttempts: number;
  breaker: { failures: number; cooldownMs: number };
  /** Appels d'IA autorisés par instance et par jour : plafond de coût. */
  dailyLimit: number;
  /** Requêtes par minute et par adresse. */
  perMinute: number;
  environment: string;
}

type Env = Record<string, string | undefined>;

const positiveInt = (value: string | undefined, fallback: number): number => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : fallback;
};

function resolve(entry: CatalogEntry, env: Env): ProviderConfig | IncompleteProvider | null {
  const keyName = entry.keyEnv.find((name) => env[name]);
  if (!keyName) return null;
  const baseUrl = entry.baseUrl ?? (entry.baseUrlEnv ? env[entry.baseUrlEnv] : undefined);
  const model = env[entry.modelEnv] || entry.defaultModel;
  const missing = [
    ...(baseUrl ? [] : [entry.baseUrlEnv ?? 'baseUrl']),
    ...(model ? [] : [entry.modelEnv]),
  ];
  if (!baseUrl || !model) return { id: entry.id, missing };
  return {
    id: entry.id,
    kind: entry.kind,
    baseUrl: baseUrl.replace(/\/+$/, ''),
    apiKey: env[keyName] as string,
    model,
    supportsVision: entry.supportsVision,
    supportsTools: entry.supportsTools,
  };
}

/** Les clés ne sont lues qu'ici, côté serveur, et ne sortent jamais dans une réponse ni un journal. */
export function readConfig(env: Env): ApiConfig {
  const providers: ProviderConfig[] = [];
  const incomplete: IncompleteProvider[] = [];
  for (const entry of FREE_PROVIDERS) {
    const resolved = resolve(entry, env);
    if (!resolved) continue;
    if ('missing' in resolved) incomplete.push(resolved);
    else providers.push(resolved);
  }
  return {
    providers,
    incomplete,
    timeoutMs: 5000,
    maxAttempts: 2,
    breaker: { failures: 3, cooldownMs: 60_000 },
    dailyLimit: positiveInt(env.AI_DAILY_LIMIT, 200),
    perMinute: positiveInt(env.AI_RATE_PER_MINUTE, 10),
    environment: env.VERCEL_ENV || 'local',
  };
}
