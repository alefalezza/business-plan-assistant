/* Impostazioni lette dalle variabili d'ambiente. */
import { fileURLToPath } from 'node:url';

type Ambiente = Record<string, string | undefined>;

export const leggiConfigurazione = (env: Ambiente = process.env) => ({
  /** Solo questo computer, se non è indicato altro: l'app non ha ancora un accesso con password. */
  indirizzo: env.INDIRIZZO?.trim() || '127.0.0.1',
  porta: Number(env.PORT) || 8080,
  /** Nomi con cui il browser può raggiungere l'app, separati da virgola. */
  hostAmmessi: (env.HOST_AMMESSI ?? 'localhost,127.0.0.1,[::1]')
    .split(',')
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean),
  cartellaDati: env.CARTELLA_DATI || './dati',
  cartellaWeb: fileURLToPath(new URL('../../dist/', import.meta.url)),
  modello: env.MODELLO_IA?.trim() || 'claude-opus-5-6',
  chiaveApi: env.ANTHROPIC_API_KEY?.trim() || undefined,
  indirizzoApi: env.ANTHROPIC_BASE_URL?.trim() || undefined,
});
export type Configurazione = ReturnType<typeof leggiConfigurazione>;
