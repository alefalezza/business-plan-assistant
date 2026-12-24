/* Consulente IA: conversazione in streaming con Claude, ricerca web facoltativa e proposte strutturate. */
import Anthropic from '@anthropic-ai/sdk';
import type { InviaEvento, RichiestaConsulente } from '../../shared/protocollo.ts';
import { spiegaErrore } from './errori.ts';
import { ISTRUZIONI } from './istruzioni.ts';
import { STRUMENTO } from './strumento.ts';

type Messaggio = Anthropic.Beta.BetaMessageParam;
type Risposta = Anthropic.Beta.BetaMessage;
type EventoStream = Anthropic.Beta.BetaRawMessageStreamEvent;

const MAX_GIRI = 6;
const MAX_TOKEN = 32_000;

const RICERCA_WEB = {
  type: 'web_search_20260318',
  name: 'web_search',
  max_uses: 6,
  user_location: { type: 'approximate', country: 'IT', timezone: 'Europe/Rome' },
} as const;

const FASI: Record<string, string> = {
  server_tool_use: 'Sto cercando sul web.',
  tool_use: 'Sto preparando le proposte.',
  thinking: 'Sto ragionando sul piano.',
};

/** Conversazione per il modello: comincia dalla persona e finisce con il piano e l'ultima domanda. */
const preparaStoria = ({ messaggi, piano, risultati, aperti, passo }: RichiestaConsulente): Messaggio[] => {
  const primo = messaggi.findIndex((m) => m.ruolo === 'user');
  const storia = messaggi.slice(primo).map((m) => ({ role: m.ruolo, content: m.testo || '(nessun testo)' }));
  const domanda = storia.pop();
  const dati = JSON.stringify({
    piano,
    risultati: risultati || 'non ancora calcolabili',
    puntiAperti: aperti,
  });
  const oggi = new Date().toISOString().slice(0, 10);
  return [
    ...storia,
    {
      role: 'user',
      content: [
        { type: 'text', text: `<piano>\n${dati}\n</piano>\nPasso aperto: ${passo}. Oggi è il ${oggi}.` },
        { type: 'text', text: domanda?.content ?? '' },
      ],
    },
  ];
};

const inoltra = (evento: EventoStream, primoGiro: boolean, invia: InviaEvento) => {
  if (evento.type === 'content_block_start') {
    const { type } = evento.content_block;
    const fase = FASI[type];
    if (fase) invia({ tipo: 'fase', dato: fase });
    else if (type === 'text' && !primoGiro) invia({ tipo: 'testo', dato: '\n\n' });
  } else if (evento.type === 'content_block_delta') {
    const { delta } = evento;
    if (delta.type === 'text_delta') invia({ tipo: 'testo', dato: delta.text });
    else if (delta.type === 'citations_delta' && 'url' in delta.citation && delta.citation.url)
      invia({ tipo: 'fonte', dato: { url: delta.citation.url, titolo: delta.citation.title || '' } });
  }
};

/** Mostra le proposte e prepara la risposta allo strumento. */
const consegnaProposte = (risposta: Risposta, invia: InviaEvento): Messaggio => {
  const chiamate = risposta.content.filter((blocco) => blocco.type === 'tool_use');
  for (const { input } of chiamate) {
    const proposte = (input as { proposte?: unknown } | null)?.proposte;
    if (Array.isArray(proposte)) invia({ tipo: 'proposte', dato: proposte });
  }
  return {
    role: 'user',
    content: chiamate.map((c) => ({
      type: 'tool_result',
      tool_use_id: c.id,
      content:
        'Proposte mostrate alla persona, che deciderà se inserirle. Se hai già detto tutto, chiudi senza aggiungere altro testo.',
    })),
  };
};

const segnalaFine = (motivo: Risposta['stop_reason'], invia: InviaEvento) => {
  if (motivo === 'end_turn') return;
  const errori: Partial<Record<string, string>> = {
    refusal: 'Il consulente non può rispondere a questa richiesta.',
    max_tokens: 'La risposta era troppo lunga ed è stata interrotta.',
  };
  invia({ tipo: 'errore', dato: errori[motivo ?? ''] ?? 'La risposta è arrivata incompleta. Riprova.' });
};

export const creaConsulente = ({
  apiKey,
  baseURL,
  modello,
}: {
  apiKey: string;
  baseURL?: string | undefined;
  modello: string;
}) => {
  const client = new Anthropic({ apiKey, baseURL });

  const conversa = async (richiesta: RichiestaConsulente, invia: InviaEvento, signal: AbortSignal) => {
    const storia = preparaStoria(richiesta);
    const tools = richiesta.web ? [STRUMENTO, RICERCA_WEB] : [STRUMENTO];
    let container: string | undefined;
    for (let giro = 0; giro < MAX_GIRI; giro++) {
      const stream = client.beta.messages.stream(
        {
          model: modello,
          max_tokens: MAX_TOKEN,
          thinking: { type: 'adaptive' },
          output_config: { effort: 'medium' },
          system: ISTRUZIONI,
          tools,
          messages: storia,
          ...(container && { container }),
          betas: ['server-side-fallback-2026-07-01'],
          fallbacks: 'default',
        },
        { signal },
      );
      for await (const evento of stream) inoltra(evento, giro === 0, invia);
      const risposta = await stream.finalMessage();
      container = risposta.container?.id ?? container;
      if (risposta.stop_reason !== 'pause_turn' && risposta.stop_reason !== 'tool_use')
        return segnalaFine(risposta.stop_reason, invia);
      storia.push({ role: 'assistant', content: risposta.content });
      if (risposta.stop_reason === 'tool_use') storia.push(consegnaProposte(risposta, invia));
    }
  };

  /** Risponde a una richiesta; `invia` manda gli eventi al browser. */
  return async (richiesta: RichiestaConsulente, invia: InviaEvento, signal: AbortSignal) => {
    try {
      await conversa(richiesta, invia, signal);
    } catch (errore) {
      if (signal.aborted) return;
      console.error('Consulente:', errore instanceof Error ? errore.message : errore);
      invia({ tipo: 'errore', dato: spiegaErrore(errore) });
    }
  };
};
