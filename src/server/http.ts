/* Risposte e lettura delle richieste, uguali per tutte le rotte. */
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { z } from 'zod';

const MAX_BODY = 2_000_000;

export const SECURITY_HEADERS = {
  'content-security-policy':
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
};

/** Errore da mostrare a chi ha fatto la richiesta. */
export class HttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export const sendJson = (res: ServerResponse, status: number, data: unknown) => {
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  res.end(JSON.stringify(data));
};

const readBody = async (req: IncomingMessage) => {
  const chunks: Buffer[] = [];
  let weight = 0;
  for await (const chunk of req) {
    weight += chunk.length;
    if (weight > MAX_BODY) throw new HttpError(413, 'Piano troppo grande');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
};

/** Corpo JSON della richiesta, controllato con lo schema indicato. */
export const readJson = async <T>(req: IncomingMessage, schema: z.ZodType<T>): Promise<T> => {
  if (!/^application\/json\b/.test(req.headers['content-type'] ?? '')) throw new HttpError(415, 'Serve JSON');
  const body = await readBody(req);
  let data: unknown;
  try {
    data = JSON.parse(body);
  } catch {
    throw new HttpError(400, 'JSON non valido');
  }
  const outcome = schema.safeParse(data);
  if (!outcome.success) throw new HttpError(400, 'Dati non validi');
  return outcome.data;
};
