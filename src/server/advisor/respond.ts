/* Consulente IA: conversazione in streaming con Claude, ricerca web facoltativa e proposte strutturate. */
import Anthropic from '@anthropic-ai/sdk';
import type { AdvisorRequest, SendEvent } from '../../shared/protocol.ts';
import { explainError } from './errors.ts';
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
        { type: 'text', text: `<piano>\n${data}\n</piano>\nPasso aperto: ${step}. Oggi è il ${today}.` },
        { type: 'text', text: question?.content ?? '' },
      ],
    },
  ];
};

const forward = (event: StreamEvent, firstRound: boolean, send: SendEvent) => {
  if (event.type === 'content_block_start') {
    const { type } = event.content_block;
    const phase = PHASES[type];
    if (phase) send({ type: 'phase', data: phase });
    else if (type === 'text' && !firstRound) send({ type: 'text', data: '\n\n' });
  } else if (event.type === 'content_block_delta') {
    const { delta } = event;
    if (delta.type === 'text_delta') send({ type: 'text', data: delta.text });
    else if (delta.type === 'citations_delta' && 'url' in delta.citation && delta.citation.url)
      send({ type: 'source', data: { url: delta.citation.url, title: delta.citation.title || '' } });
  }
};

/** Mostra le proposte e prepara la risposta allo strumento. */
const deliverProposals = (message: ModelMessage, send: SendEvent): MessageParam => {
  const calls = message.content.filter((block) => block.type === 'tool_use');
  for (const { input } of calls) {
    const proposals = (input as { proposals?: unknown } | null)?.proposals;
    if (Array.isArray(proposals)) send({ type: 'proposals', data: proposals });
  }
  return {
    role: 'user',
    content: calls.map((c) => ({
      type: 'tool_result',
      tool_use_id: c.id,
      content:
        'Proposte mostrate alla persona, che deciderà se inserirle. Se hai già detto tutto, chiudi senza aggiungere altro testo.',
    })),
  };
};

const reportEnd = (reason: ModelMessage['stop_reason'], send: SendEvent) => {
  if (reason === 'end_turn') return;
  const errors: Partial<Record<string, string>> = {
    refusal: 'Il consulente non può rispondere a questa richiesta.',
    max_tokens: 'La risposta era troppo lunga ed è stata interrotta.',
  };
  send({ type: 'error', data: errors[reason ?? ''] ?? 'La risposta è arrivata incompleta. Riprova.' });
};

export const createAdvisor = ({
  apiKey,
  baseURL,
  model,
}: {
  apiKey: string;
  baseURL?: string | undefined;
  model: string;
}) => {
  const client = new Anthropic({ apiKey, baseURL });

  const converse = async (request: AdvisorRequest, send: SendEvent, signal: AbortSignal) => {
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
      for await (const event of stream) forward(event, round === 0, send);
      const message = await stream.finalMessage();
      container = message.container?.id ?? container;
      if (message.stop_reason !== 'pause_turn' && message.stop_reason !== 'tool_use')
        return reportEnd(message.stop_reason, send);
      history.push({ role: 'assistant', content: message.content });
      if (message.stop_reason === 'tool_use') history.push(deliverProposals(message, send));
    }
  };

  /** Risponde a una richiesta; `send` manda gli eventi al browser. */
  return async (request: AdvisorRequest, send: SendEvent, signal: AbortSignal) => {
    try {
      await converse(request, send, signal);
    } catch (error) {
      if (signal.aborted) return;
      console.error('Consulente:', error instanceof Error ? error.message : error);
      send({ type: 'error', data: explainError(error) });
    }
  };
};
