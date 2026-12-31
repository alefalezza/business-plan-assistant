/*
 * Fornitori di IA raggiungibili dal browser. Aggiungerne uno compatibile con OpenAI richiede solo una voce
 * in PROVIDERS: da qui si ricava anche la CSP della pagina.
 */
import type { LanguageModel } from 'ai';

type Protocol = 'openai-compatible' | 'openai' | 'anthropic';
export interface Provider {
  id: string;
  name: string;
  protocol: Protocol;
  /** Per il programma locale è solo il valore proposto: l'indirizzo lo sceglie la persona. */
  baseURL: string;
  local?: boolean;
  /** Pagina in cui la persona crea la chiave. */
  keysPage?: string;
  /** Percorso che risponde solo a una chiave valida, se l'elenco dei modelli è pubblico. */
  keyCheck?: string;
  /** Chi riceve i dati, per la persona. */
  recipient: string;
}

export const PROVIDERS: readonly Provider[] = [
  {
    id: 'openrouter',
    name: 'OpenRouter',
    protocol: 'openai-compatible',
    baseURL: 'https://openrouter.ai/api/v1',
    keysPage: 'https://openrouter.ai/settings/keys',
    keyCheck: '/key',
    recipient: 'OpenRouter e il fornitore del modello scelto',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    protocol: 'openai',
    baseURL: 'https://api.openai.com/v1',
    keysPage: 'https://platform.openai.com/api-keys',
    recipient: 'OpenAI',
  },
  {
    id: 'anthropic',
    name: 'Claude',
    protocol: 'anthropic',
    baseURL: 'https://api.anthropic.com/v1',
    keysPage: 'https://platform.claude.com/settings/keys',
    recipient: 'Anthropic',
  },
  {
    id: 'mistral',
    name: 'Mistral',
    protocol: 'openai-compatible',
    baseURL: 'https://api.mistral.ai/v1',
    keysPage: 'https://console.mistral.ai/api-keys',
    recipient: 'Mistral',
  },
  {
    id: 'gemini',
    name: 'Gemini',
    protocol: 'openai-compatible',
    baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai',
    keysPage: 'https://aistudio.google.com/apikey',
    recipient: 'Google',
  },
  {
    id: 'local',
    name: 'Programma su questo computer',
    protocol: 'openai-compatible',
    baseURL: 'http://localhost:11434/v1',
    local: true,
    recipient: 'il programma su questo computer, che li inoltra se il modello scelto è remoto',
  },
];

/** Destinazioni da ammettere in `connect-src`. */
export const connectSources = () => [
  ...PROVIDERS.filter((p) => !p.local).map((p) => new URL(p.baseURL).origin),
  'http://localhost:*',
  'http://127.0.0.1:*',
];

/** Collegamento pronto all'uso. La chiave vive solo in memoria. */
export interface Connection {
  provider: Provider;
  baseURL: string;
  apiKey: string;
  model: string;
}
export type Access = Omit<Connection, 'model'>;

/** Errore con un messaggio per la persona. */
export class AssistantError extends Error {}

export const localBaseURL = (address: string) => {
  const url = URL.parse(address.trim());
  if (url?.protocol !== 'http:' || !['localhost', '127.0.0.1'].includes(url.hostname))
    throw new AssistantError('Serve un indirizzo di questo computer, per esempio http://localhost:11434.');
  return `${url.origin}/v1`;
};

const VERSION = { 'anthropic-version': '2023-06-01' };
const FROM_BROWSER = { 'anthropic-dangerous-direct-browser-access': 'true' };

/**
 * Richieste solo verso il fornitore scelto. Toglie `user-agent`, che AI SDK aggiunge e che i fornitori non
 * ammettono dal browser; rifiuta i reindirizzamenti, che porterebbero la chiave altrove.
 */
export const guardedFetch =
  (baseURL: string, send: typeof fetch): typeof fetch =>
  (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    if (!url.startsWith(`${baseURL}/`)) throw new AssistantError('Destinazione non ammessa.');
    const headers = new Headers(init?.headers);
    headers.delete('user-agent');
    return send(url, {
      ...init,
      headers,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
    });
  };

/** Ogni SDK si scarica solo quando serve. */
export const loadModel = async (connection: Connection, send: typeof fetch): Promise<LanguageModel> => {
  const { provider, baseURL, apiKey, model } = connection;
  const options = { baseURL, apiKey, fetch: guardedFetch(baseURL, send) };
  switch (provider.protocol) {
    case 'anthropic': {
      const { createAnthropic } = await import('@ai-sdk/anthropic');
      return createAnthropic({ ...options, headers: FROM_BROWSER })(model);
    }
    case 'openai': {
      const { createOpenAI } = await import('@ai-sdk/openai');
      return createOpenAI(options).responses(model);
    }
    case 'openai-compatible': {
      const { createOpenAICompatible } = await import('@ai-sdk/openai-compatible');
      return createOpenAICompatible({ ...options, name: provider.id, apiKey: apiKey || undefined })(model);
    }
  }
};

/** Verifica l'accesso ed elenca i modelli, senza inviare dati dell'app. */
export const listModels = async (access: Access, send: typeof fetch = fetch): Promise<string[]> => {
  const { provider, baseURL, apiKey } = access;
  if (!provider.local && !apiKey) throw new AssistantError('Inserisci la chiave.');
  const headers: Record<string, string> =
    provider.protocol === 'anthropic'
      ? { 'x-api-key': apiKey, ...VERSION, ...FROM_BROWSER }
      : apiKey
        ? { authorization: `Bearer ${apiKey}` }
        : {};
  const read = async (path: string) => {
    const signal = AbortSignal.timeout(10_000);
    const response = await guardedFetch(baseURL, send)(`${baseURL}${path}`, { headers, signal }).catch(() => {
      throw new AssistantError(explain(null, provider));
    });
    // Durante la verifica Gemini risponde 400, non 401, a una chiave errata.
    if (!response.ok)
      throw new AssistantError(explain(response.status === 400 ? 401 : response.status, provider));
    return response.json().catch(() => null);
  };
  if (provider.keyCheck) await read(provider.keyCheck);
  const body = await read(provider.protocol === 'anthropic' ? '/models?limit=100' : '/models');
  const list: unknown[] = Array.isArray(body?.data) ? body.data : [];
  const ids = list.map((m) => (m as { id?: unknown } | null)?.id).filter((id) => typeof id === 'string');
  if (!ids.length) throw new AssistantError(`${provider.name} risponde ma non elenca modelli.`);
  return ids.sort();
};

/** Spiega un errore a partire dallo stato HTTP; null se la risposta non è arrivata o non è leggibile. */
export const explain = (status: number | null, { name, local }: Provider) => {
  if (status === null)
    return local
      ? 'Il programma non risponde. Controlla che sia avviato e che accetti richieste da questa pagina.'
      : `${name} non risponde: può mancare la rete, oppure la chiave è rifiutata.`;
  if (status === 401) return `${name} non accetta la chiave.`;
  if (status === 402) return `Il credito su ${name} è finito.`;
  if (status === 403) return `${name} non permette questa richiesta.`;
  if (status === 404) return `${name} non trova il modello scelto.`;
  if (status === 429) return `Hai raggiunto il limite di ${name}. Riprova più tardi.`;
  if (status >= 500) return `${name} ha un problema. Riprova tra poco.`;
  return `${name} ha rifiutato la richiesta (errore ${status}).`;
};
