export interface ProviderConfig {
  id: 'gemini' | 'compatible';
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface ApiConfig {
  /** Fournisseurs configurés, par ordre de préférence. */
  providers: ProviderConfig[];
  timeoutMs: number;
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

/** Les clés ne sont lues qu'ici, côté serveur, et ne sortent jamais dans une réponse ni un journal. */
export function readConfig(env: Env): ApiConfig {
  const providers: ProviderConfig[] = [];
  // La variable peut être définie sous GEMINI_API_KEY (convention) ou Gemini_Key
  // (nom utilisé dans les réglages du projet Vercel). Les deux alias sont acceptés.
  const geminiKey = env.GEMINI_API_KEY || env.Gemini_Key;
  if (geminiKey) {
    providers.push({
      id: 'gemini',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      apiKey: geminiKey,
      model: env.GEMINI_MODEL || 'gemini-4-hydrogen',
    });
  }
  if (env.OPENAI_COMPAT_API_KEY && env.OPENAI_COMPAT_BASE_URL && env.OPENAI_COMPAT_MODEL) {
    providers.push({
      id: 'compatible',
      baseUrl: env.OPENAI_COMPAT_BASE_URL.replace(/\/+$/, ''),
      apiKey: env.OPENAI_COMPAT_API_KEY,
      model: env.OPENAI_COMPAT_MODEL,
    });
  }
  return {
    providers,
    timeoutMs: 5000,
    maxAttempts: 3,
    breaker: { failures: 3, cooldownMs: 60_000 },
    dailyLimit: positiveInt(env.AI_DAILY_LIMIT, 200),
    perMinute: positiveInt(env.AI_RATE_PER_MINUTE, 10),
    environment: env.VERCEL_ENV || 'local',
  };
}
