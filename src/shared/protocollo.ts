/* Messaggi scambiati tra browser e server con il consulente IA. */
import { z } from 'zod';

export const schemaRichiestaConsulente = z.object({
  messaggi: z
    .array(z.object({ ruolo: z.enum(['user', 'assistant']), testo: z.string() }))
    .refine((m) => m.at(-1)?.ruolo === 'user'),
  /** Cerca anche sul web. */
  web: z.boolean().catch(false),
  passo: z.string(),
  piano: z.unknown(),
  risultati: z.unknown(),
  /** Titoli dei punti ancora aperti. */
  aperti: z.array(z.string()),
});
export type RichiestaConsulente = z.output<typeof schemaRichiestaConsulente>;

/** Una riga JSON per evento. */
export type EventoConsulente =
  | { tipo: 'testo'; dato: string }
  | { tipo: 'fase'; dato: string }
  | { tipo: 'errore'; dato: string }
  | { tipo: 'fonte'; dato: { url: string; titolo: string } }
  | { tipo: 'proposte'; dato: unknown[] };
export type InviaEvento = (evento: EventoConsulente) => void;

export interface StatoServer {
  /** Vero se il consulente IA è configurato. */
  ia: boolean;
  modello: string;
}
