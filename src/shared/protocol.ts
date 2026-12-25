/* Messaggi scambiati tra browser e server con il consulente IA. */
import { z } from 'zod';

export const advisorRequestSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(['user', 'assistant']), text: z.string() }))
    .refine((m) => m.at(-1)?.role === 'user'),
  /** Cerca anche sul web. */
  web: z.boolean().catch(false),
  step: z.string(),
  plan: z.unknown(),
  results: z.unknown(),
  /** Titoli dei punti ancora aperti. */
  openIssues: z.array(z.string()),
});
export type AdvisorRequest = z.output<typeof advisorRequestSchema>;

/** Una riga JSON per evento. */
export type AdvisorEvent =
  | { type: 'text'; data: string }
  | { type: 'phase'; data: string }
  | { type: 'error'; data: string }
  | { type: 'source'; data: { url: string; title: string } }
  | { type: 'proposals'; data: unknown[] };
export type SendEvent = (event: AdvisorEvent) => void;

export interface ServerStatus {
  /** Vero se il consulente IA è configurato. */
  ai: boolean;
  model: string;
}
