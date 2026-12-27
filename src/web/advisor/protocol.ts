/* Richiesta al consulente ed eventi della risposta, uguali per ogni fornitore di IA. */
import type { Plan } from '../../shared/schema/plan.ts';
import type { Step } from '../../shared/steps.ts';
import type { summarizeResults } from './resultsSummary.ts';

export interface AdvisorRequest {
  /** L'ultimo messaggio è la domanda della persona. */
  messages: { role: 'user' | 'assistant'; text: string }[];
  /** Cerca anche sul web, se il fornitore lo permette. */
  web: boolean;
  step: Step;
  plan: Omit<Plan, 'chat'>;
  results: ReturnType<typeof summarizeResults>;
  /** Titoli dei punti ancora aperti. */
  openIssues: string[];
}

export type AdvisorEvent =
  | { type: 'text'; data: string }
  | { type: 'phase'; data: string }
  | { type: 'error'; data: string }
  /** Avviso che accompagna una risposta comunque valida. */
  | { type: 'notice'; data: string }
  | { type: 'source'; data: { url: string; title: string } }
  | { type: 'proposals'; data: unknown[] };

export interface AdvisorProvider {
  /** Chi riceve i dati: il consenso vale per questo destinatario. */
  recipient: string;
  model: string;
  /** Dove vengono elaborati i dati, per la persona. */
  destination: string;
  canSearchWeb: boolean;
  ask(request: AdvisorRequest, signal: AbortSignal): AsyncIterable<AdvisorEvent>;
}

/** Errore con un messaggio per la persona. */
export class ProviderError extends Error {}
