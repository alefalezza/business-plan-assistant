/*
 * Modello che gira sul computer della persona, attraverso un programma con API compatibile con OpenAI,
 * come Ollama o LM Studio.
 */
import { type AdvisorEvent, type AdvisorProvider, ProviderError } from '../protocol.ts';
import { readLines } from '../stream.ts';
import { buildLocalMessages } from './localContext.ts';
import { TOOL } from './tool.ts';

export const DEFAULT_ADDRESS = 'http://localhost:11434';
const TIMEOUT = 8000;
/** Un token vale di solito 3 o 4 caratteri: sotto questa soglia il testo è stato quasi certamente tagliato. */
const MAX_CHARACTERS_PER_TOKEN = 6;

const TOOLS = [
  {
    type: 'function',
    function: { name: TOOL.name, description: TOOL.description, parameters: TOOL.input_schema },
  },
];

/** Solo questo computer: è anche l'unica destinazione locale ammessa dalla pagina. */
export const parseAddress = (text: string) => {
  const url = URL.parse(text.trim());
  if (url?.protocol !== 'http:' || !['localhost', '127.0.0.1'].includes(url.hostname))
    throw new ProviderError(`Serve un indirizzo di questo computer, per esempio ${DEFAULT_ADDRESS}.`);
  return url.origin;
};

const unreachable = () =>
  new ProviderError(
    `Il programma non risponde. Controlla che sia avviato, che accetti richieste da ${location.origin} e che il browser abbia il permesso di collegarsi a questo computer.`,
  );

const call = async (url: string, init: RequestInit) => {
  const response = await fetch(url, init).catch((error) => {
    if (init.signal?.aborted && error?.name === 'AbortError') throw error;
    throw unreachable();
  });
  if (response.ok) return response;
  if (response.status === 403) throw unreachable();
  const body = await response.json().catch(() => null);
  const reason = body?.error?.message ?? body?.error;
  throw new ProviderError(
    `Il programma locale ha risposto con un errore${typeof reason === 'string' ? `: ${reason}` : '.'}`,
  );
};

/** Modelli disponibili nel programma; serve anche a verificare il collegamento. */
export const listLocalModels = async (address: string): Promise<string[]> => {
  const response = await call(`${address}/v1/models`, { signal: AbortSignal.timeout(TIMEOUT) });
  const body = await response.json().catch(() => null);
  const models: unknown[] = Array.isArray(body?.data) ? body.data : [];
  const ids = models.map((m) => (m as { id?: unknown } | null)?.id).filter((id) => typeof id === 'string');
  if (!ids.length)
    throw new ProviderError('Il programma risponde ma non ha modelli: scaricane uno e riprova.');
  return ids;
};

interface Chunk {
  choices?: {
    delta?: {
      content?: string | null;
      reasoning?: string | null;
      reasoning_content?: string | null;
      tool_calls?: { index?: number; function?: { arguments?: string } }[];
    };
    finish_reason?: string | null;
  }[];
  usage?: { prompt_tokens?: number } | null;
  error?: { message?: string };
}

const parseChunk = (line: string): Chunk | null => {
  if (!line.startsWith('data:')) return null;
  try {
    return JSON.parse(line.slice(5));
  } catch {
    return null; // «[DONE]» e righe incomplete
  }
};

const proposalsIn = (call: string): unknown[] => {
  try {
    const { proposals } = JSON.parse(call);
    return Array.isArray(proposals) ? proposals : [];
  } catch {
    return [];
  }
};

const TRUNCATED =
  'Il modello potrebbe non aver letto tutto: il suo contesto sembra troppo piccolo. Aumentalo nel programma, per esempio a 16.384 token.';

async function* readAnswer(body: ReadableStream<Uint8Array>, sent: number): AsyncGenerator<AdvisorEvent> {
  const calls: string[] = [];
  let finish: string | null | undefined;
  let read = 0;
  let thinking = false;
  for await (const line of readLines(body)) {
    const chunk = parseChunk(line);
    if (!chunk) continue;
    if (chunk.error) throw new ProviderError(`Il modello si è fermato: ${chunk.error.message ?? 'errore'}`);
    read = chunk.usage?.prompt_tokens ?? read;
    const choice = chunk.choices?.[0];
    finish = choice?.finish_reason ?? finish;
    const delta = choice?.delta;
    if (!thinking && (delta?.reasoning || delta?.reasoning_content)) {
      thinking = true;
      yield { type: 'phase', data: 'Sto ragionando sul piano.' };
    }
    if (delta?.content) yield { type: 'text', data: delta.content };
    for (const { index = 0, function: part } of delta?.tool_calls ?? []) {
      if (calls[index] === undefined) yield { type: 'phase', data: 'Sto preparando le proposte.' };
      calls[index] = (calls[index] ?? '') + (part?.arguments ?? '');
    }
  }
  const proposals = calls.filter((c) => c !== undefined).flatMap(proposalsIn);
  if (proposals.length) yield { type: 'proposals', data: proposals };
  if (finish === 'length')
    yield { type: 'error', data: 'La risposta era troppo lunga ed è stata interrotta.' };
  if (read && read < sent / MAX_CHARACTERS_PER_TOKEN) yield { type: 'notice', data: TRUNCATED };
}

export const createLocal = ({ address, model }: { address: string; model: string }): AdvisorProvider => ({
  recipient: `local ${address}`,
  model,
  destination: `I dati vanno al programma su questo computer (${address}). Se il modello scelto è remoto, il programma li inoltra.`,
  canSearchWeb: false,
  async *ask(request, signal) {
    const messages = buildLocalMessages(request);
    const content = JSON.stringify({ messages, tools: TOOLS });
    try {
      const response = await call(`${address}/v1/chat/completions`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        signal,
        body: JSON.stringify({
          model,
          messages,
          tools: TOOLS,
          stream: true,
          stream_options: { include_usage: true },
        }),
      });
      if (response.body) yield* readAnswer(response.body, content.length);
    } catch (error) {
      if (signal.aborted) return;
      const known = error instanceof ProviderError;
      yield { type: 'error', data: known ? error.message : 'Il programma locale ha interrotto la risposta.' };
    }
  },
});
