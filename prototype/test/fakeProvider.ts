/*
 * Programma locale finto, per provare la pagina senza chiavi né modelli: `pnpm fake`, poi collega
 * http://localhost:11999. Con «nota» nella domanda legge una nota, con «segna» propone una modifica.
 */
import { createServer } from 'node:http';
import { type Reply, streams } from './streams.ts';

const replyTo = (body: string): Reply => {
  const last = JSON.parse(body).messages.at(-1);
  if (last.role === 'tool') return { text: `Risultato ricevuto: ${last.content}\n<img src=x> **fine**` };
  const question = String(last.content).split('</dati>').at(-1) ?? '';
  if (question.includes('nota')) return { call: 'leggi_nota', input: { id: 3 } };
  if (question.includes('segna')) return { call: 'modifica_attivita', input: { id: 1, status: 'fatta' } };
  return { text: 'Sono un modello finto.' };
};

createServer(async (request, response) => {
  response.setHeader('access-control-allow-origin', 'http://localhost:5190');
  response.setHeader('access-control-allow-headers', 'authorization,content-type');
  if (request.method === 'OPTIONS') return response.end();
  if (request.url === '/v1/models') return response.end('{"data":[{"id":"modello-finto"}]}');
  let body = '';
  for await (const chunk of request) body += chunk;
  response.setHeader('content-type', 'text/event-stream');
  response.end(streams['openai-compatible'](replyTo(body)));
}).listen(11999, 'localhost', () => console.log('http://localhost:11999'));
