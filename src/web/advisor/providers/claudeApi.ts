/*
 * Claude chiamato direttamente dal browser: conversazione in streaming, ricerca web facoltativa e proposte
 * strutturate. Porta con sé l'SDK di Anthropic: si carica solo quando serve, da `claude.ts`.
 */
import Anthropic from '@anthropic-ai/sdk';
import { stepName } from '../../../shared/steps.ts';
import { type AdvisorEvent, type AdvisorRequest, ProviderError } from '../protocol.ts';
import { explainError } from './claudeErrors.ts';
import { INSTRUCTIONS } from './instructions.ts';
import { TOOL } from './tool.ts';

type MessageParam = Anthropic.Beta.BetaMessageParam;
type ModelMessage = Anthropic.Beta.BetaMessage;
type StreamEvent = Anthropic.Beta.BetaRawMessageStreamEvent;

const MAX_ROUNDS = 6;
const MAX_TOKENS = 32_000;

const WEB_SEARCH = {
  type: 'web_search_20260318',
  name: 'web_search',
  max_uses: 6,
  user_location: { type: 'approximate', country: 'IT', timezone: 'Europe/Rome' },
} as const;

const PHASES: Record<string, string> = {
  server_tool_use: 'Sto cercando sul web.',
  tool_use: 'Sto preparando le proposte.',
  thinking: 'Sto ragionando sul piano.',
};

/** Conversazione per il modello: comincia dalla persona e finisce con il piano e l'ultima domanda. */
const buildHistory = ({ messages, plan, results, openIssues, step }: AdvisorRequest): MessageParam[] => {
  const first = messages.findIndex((m) => m.role === 'user');
  const history = messages.slice(first).map((m) => ({ role: m.role, content: m.text || '(nessun testo)' }));
  const question = history.pop();
  const data = JSON.stringify({
    plan,
    results: results || 'non ancora calcolabili',
    openIssues,
  });
  const today = new Date().toISOString().slice(0, 10);
  return [
    ...history,
    {
      role: 'user',
      content: [
        {
          type: 'text',
          text: `<piano>\n${data}\n</piano>\nPasso aperto: ${stepName(step)}. Oggi è il ${today}.`,
        },
        { type: 'text', text: question?.content ?? '' },
      ],
    },
  ];
};

function* forward(event: StreamEvent, firstRound: boolean): Generator<AdvisorEvent> {
  if (event.type === 'content_block_start') {
    const { type } = event.content_block;
    const phase = PHASES[type];
    if (phase) yield { type: 'phase', data: phase };
    else if (type === 'text' && !firstRound) yield { type: 'text', data: '\n\n' };
  } else if (event.type === 'content_block_delta') {
    const { delta } = event;
    if (delta.type === 'text_delta') yield { type: 'text', data: delta.text };
    else if (delta.type === 'citations_delta' && 'url' in delta.citation && delta.citation.url)
      yield { type: 'source', data: { url: delta.citation.url, title: delta.citation.title || '' } };
  }
}

const toolCalls = (message: ModelMessage) => message.content.filter((block) => block.type === 'tool_use');

function* proposalsIn(message: ModelMessage): Generator<AdvisorEvent> {
  for (const { input } of toolCalls(message)) {
    const proposals = (input as { proposals?: unknown } | null)?.proposals;
    if (Array.isArray(proposals)) yield { type: 'proposals', data: proposals };
  }
}

const toolResults = (message: ModelMessage): MessageParam => ({
  role: 'user',
  content: toolCalls(message).map((c) => ({
    type: 'tool_result',
    tool_use_id: c.id,
    content:
      'Proposte mostrate alla persona, che deciderà se inserirle. Se hai già detto tutto, chiudi senza aggiungere altro testo.',
  })),
});

const END_ERRORS: Partial<Record<string, string>> = {
  refusal: 'Il consulente non può rispondere a questa richiesta.',
  max_tokens: 'La risposta era troppo lunga ed è stata interrotta.',
};

interface Access {
  apiKey: string;
  /** Sostituito nei test. */
  baseURL?: string;
}
// La chiave è della persona e resta nel suo browser: nessun altro può usarla da qui.
const connect = ({ apiKey, baseURL }: Access) =>
  new Anthropic({ apiKey, baseURL, dangerouslyAllowBrowser: true });

async function* converse(
  client: Anthropic,
  model: string,
  request: AdvisorRequest,
  signal: AbortSignal,
): AsyncGenerator<AdvisorEvent> {
  const history = buildHistory(request);
  const tools = request.web ? [TOOL, WEB_SEARCH] : [TOOL];
  let container: string | undefined;
  for (let round = 0; round < MAX_ROUNDS; round++) {
    const stream = client.beta.messages.stream(
      {
        model,
        max_tokens: MAX_TOKENS,
        thinking: { type: 'adaptive' },
        output_config: { effort: 'medium' },
        system: INSTRUCTIONS,
        tools,
        messages: history,
        ...(container && { container }),
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
      },
      { signal },
    );
    for await (const event of stream) yield* forward(event, round === 0);
    const message = await stream.finalMessage();
    container = message.container?.id ?? container;
    const { stop_reason: reason } = message;
    if (reason === 'end_turn') return;
    if (reason !== 'pause_turn' && reason !== 'tool_use') {
      const data = END_ERRORS[reason ?? ''] ?? 'La risposta è arrivata incompleta. Riprova.';
      yield { type: 'error', data };
      return;
    }
    history.push({ role: 'assistant', content: message.content });
    if (reason === 'tool_use') {
      yield* proposalsIn(message);
      history.push(toolResults(message));
    }
  }
}

export async function* askClaude(
  access: Access & { model: string },
  request: AdvisorRequest,
  signal: AbortSignal,
): AsyncGenerator<AdvisorEvent> {
  try {
    yield* converse(connect(access), access.model, request, signal);
  } catch (error) {
    if (!signal.aborted) yield { type: 'error', data: explainError(error) };
  }
}

/** Controlla che la chiave possa usare il modello, senza inviare dati del piano. */
export const checkClaude = async ({ model, ...access }: Access & { model: string }) => {
  try {
    await connect(access).models.retrieve(model);
  } catch (error) {
    throw new ProviderError(explainError(error));
  }
};
