/* Risposte e lettura delle richieste, uguali per tutte le rotte. */
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { z } from 'zod';

const MAX_CORPO = 2_000_000;

export const INTESTAZIONI_SICUREZZA = {
  'content-security-policy':
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
};

/** Errore da mostrare a chi ha fatto la richiesta. */
export class ErroreHttp extends Error {
  readonly stato: number;
  constructor(stato: number, messaggio: string) {
    super(messaggio);
    this.stato = stato;
  }
}

export const rispondiJson = (res: ServerResponse, stato: number, dati: unknown) => {
  res.writeHead(stato, {
    ...INTESTAZIONI_SICUREZZA,
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  res.end(JSON.stringify(dati));
};

const leggiCorpo = async (req: IncomingMessage) => {
  const pezzi: Buffer[] = [];
  let peso = 0;
  for await (const pezzo of req) {
    peso += pezzo.length;
    if (peso > MAX_CORPO) throw new ErroreHttp(413, 'Piano troppo grande');
    pezzi.push(pezzo);
  }
  return Buffer.concat(pezzi).toString('utf8');
};

/** Corpo JSON della richiesta, controllato con lo schema indicato. */
export const leggiJson = async <T>(req: IncomingMessage, schema: z.ZodType<T>): Promise<T> => {
  if (!/^application\/json\b/.test(req.headers['content-type'] ?? ''))
    throw new ErroreHttp(415, 'Serve JSON');
  const corpo = await leggiCorpo(req);
  let dati: unknown;
  try {
    dati = JSON.parse(corpo);
  } catch {
    throw new ErroreHttp(400, 'JSON non valido');
  }
  const esito = schema.safeParse(dati);
  if (!esito.success) throw new ErroreHttp(400, 'Dati non validi');
  return esito.data;
};
