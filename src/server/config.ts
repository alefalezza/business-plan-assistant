/* Impostazioni lette dalle variabili d'ambiente. */
import { fileURLToPath } from 'node:url';

type Environment = Record<string, string | undefined>;

export const readConfig = (env: Environment = process.env) => ({
  /** Solo questo computer, se non è indicato altro: l'app non ha ancora un accesso con password. */
  address: env.BIND_ADDRESS?.trim() || '127.0.0.1',
  port: Number(env.PORT) || 8080,
  /** Nomi con cui il browser può raggiungere l'app, separati da virgola. */
  allowedHosts: (env.ALLOWED_HOSTS ?? 'localhost,127.0.0.1,[::1]')
    .split(',')
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean),
  dataDir: env.DATA_DIR || './data',
  webDir: fileURLToPath(new URL('../../dist/', import.meta.url)),
  model: env.AI_MODEL?.trim() || 'claude-opus-5-6',
  apiKey: env.ANTHROPIC_API_KEY?.trim() || undefined,
  apiBaseUrl: env.ANTHROPIC_BASE_URL?.trim() || undefined,
});
export type Config = ReturnType<typeof readConfig>;
