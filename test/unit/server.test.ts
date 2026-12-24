import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type RequestListener, request, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, test, vi } from 'vitest';
import { creaApp } from '../../src/server/app.ts';
import { type Archivio, creaArchivio } from '../../src/server/archivio.ts';
import { leggiConfigurazione } from '../../src/server/configurazione.ts';
import { creaConsulente } from '../../src/server/consulente/rispondi.ts';
import type { EventoConsulente } from '../../src/shared/protocollo.ts';

let cartella: string;
let archivio: Archivio;
let server: Server;
let base: string;
const chiusure: (() => void)[] = [];

const ascolta = (s: Server) =>
  new Promise<string>((ok) => {
    s.listen(0, '127.0.0.1', () => ok(`http://127.0.0.1:${(s.address() as AddressInfo).port}`));
  });

beforeEach(async () => {
  cartella = mkdtempSync(join(tmpdir(), 'bpa-'));
  writeFileSync(join(cartella, 'index.html'), 'pagina');
  archivio = creaArchivio(cartella);
  server = creaApp({
    archivio,
    consulente: null,
    modello: 'prova',
    cartellaWeb: cartella,
    hostAmmessi: leggiConfigurazione({}).hostAmmessi,
  });
  base = await ascolta(server);
});
afterEach(() => {
  server.closeAllConnections();
  server.close();
  archivio.chiudi();
  for (const chiudi of chiusure.splice(0)) chiudi();
  rmSync(cartella, { recursive: true });
});

const metti = (id: string, corpo: unknown) =>
  fetch(`${base}/api/piani/${id}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(corpo),
  });
/** fetch non permette di cambiare l'header Host. */
const statoCon = (headers: Record<string, string>, percorso = '/api/piani') =>
  new Promise<number | undefined>((ok) => {
    request(`${base}${percorso}`, { headers }, (r) => {
      r.resume();
      ok(r.statusCode);
    }).end();
  });

test('salva, rilegge ed elimina un piano, contando le versioni', async () => {
  const piano = { id: 'a', upd: 1, f: { nome: 'A' } };
  assert.deepEqual(await (await metti('a', { piano, versione: 0 })).json(), { versione: 1 });
  const dopo = { ...piano, upd: 2 };
  assert.deepEqual(await (await metti('a', { piano: dopo, versione: 1 })).json(), { versione: 2 });
  assert.deepEqual(await (await fetch(`${base}/api/piani`)).json(), [{ piano: dopo, versione: 2 }]);
  await fetch(`${base}/api/piani/a`, { method: 'DELETE' });
  assert.deepEqual(await (await fetch(`${base}/api/piani`)).json(), []);
});

test('chi parte da una versione superata riceve un conflitto, non un falso "salvato"', async () => {
  await metti('a', { piano: { id: 'a', upd: 1 }, versione: 0 });
  await metti('a', { piano: { id: 'a', upd: 2 }, versione: 1 });
  const conflitto = await metti('a', { piano: { id: 'a', upd: 3 }, versione: 1 });
  assert.equal(conflitto.status, 409);
  assert.deepEqual(await conflitto.json(), { piano: { id: 'a', upd: 2 }, versione: 2 });
  // Nuovo tentativo dopo una risposta andata persa: il contenuto è già quello.
  assert.equal((await metti('a', { piano: { id: 'a', upd: 2 }, versione: 1 })).status, 200);
});

test('un archivio creato prima delle versioni si apre con i suoi piani', () => {
  const vecchia = mkdtempSync(join(tmpdir(), 'bpa-vecchio-'));
  chiusure.push(() => rmSync(vecchia, { recursive: true }));
  const db = new DatabaseSync(join(vecchia, 'piani.sqlite'));
  db.exec('CREATE TABLE piani (id TEXT PRIMARY KEY, upd INTEGER NOT NULL, dati TEXT NOT NULL)');
  db.exec(`INSERT INTO piani VALUES ('a', 5, '{"id":"a","upd":5}')`);
  db.close();
  const aperto = creaArchivio(vecchia);
  assert.deepEqual(aperto.tutti(), [{ piano: { id: 'a', upd: 5 }, versione: 1 }]);
  assert.deepEqual(aperto.salva({ id: 'a', upd: 6 }, 1), { esito: 'salvato', versione: 2 });
  aperto.chiudi();
});

test('risponde solo a questo computer e alle proprie pagine', async () => {
  assert.equal(leggiConfigurazione({}).indirizzo, '127.0.0.1');
  assert.equal(await statoCon({}), 200);
  assert.equal(await statoCon({ host: 'localhost:8080' }), 200);
  assert.equal(await statoCon({ host: 'sito-malevolo.example' }), 403);
  assert.equal(await statoCon({ 'sec-fetch-site': 'cross-site' }), 403);
});

test('richieste non valide ricevono un errore chiaro', async () => {
  assert.equal((await metti('a', { piano: { id: 'b' }, versione: 0 })).status, 400);
  assert.equal((await metti('a', { piano: { id: 'a' } })).status, 400);
  assert.equal((await fetch(`${base}/api/piani/a`, { method: 'PUT', body: 'x' })).status, 415);
  assert.equal((await fetch(`${base}/api/altro`)).status, 404);
  const consulente = await fetch(`${base}/api/consulente`, { method: 'POST' });
  assert.equal(consulente.status, 503);
  assert.equal((await fetch(`${base}/`)).status, 200);
  assert.equal(await statoCon({}, '/%E0%A4%A'), 400);
  assert.equal(await statoCon({}, '/..%2f..%2fpackage.json'), 404);
  assert.equal(await statoCon({}, '/piani.sqlite'), 404);
});

/** API finta: risponde in streaming con i blocchi indicati, uno scambio alla volta. */
const apiFinta = async (scambi: { blocchi: object[]; motivo: string }[]) => {
  // biome-ignore lint/suspicious/noExplicitAny: corpo libero della richiesta
  const richieste: any[] = [];
  const gestore: RequestListener = async (req, res) => {
    let corpo = '';
    for await (const pezzo of req) corpo += pezzo;
    richieste.push(JSON.parse(corpo));
    const scambio = scambi[richieste.length - 1];
    if (!scambio) {
      res.writeHead(401, { 'content-type': 'application/json' });
      res.end('{"type":"error","error":{"type":"authentication_error","message":"no"}}');
      return;
    }
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    const invia = (type: string, dati: object) =>
      res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...dati })}\n\n`);
    const usage = { input_tokens: 1, output_tokens: 1 };
    invia('message_start', {
      message: {
        id: 'm',
        type: 'message',
        role: 'assistant',
        model: 'x',
        content: [],
        stop_reason: null,
        usage,
      },
    });
    // biome-ignore lint/suspicious/noExplicitAny: blocchi di prova
    scambio.blocchi.forEach((blocco: any, index) => {
      const testo = blocco.type === 'text';
      invia('content_block_start', {
        index,
        content_block: testo ? { type: 'text', text: '' } : { ...blocco, input: {} },
      });
      invia('content_block_delta', {
        index,
        delta: testo
          ? { type: 'text_delta', text: blocco.text }
          : { type: 'input_json_delta', partial_json: JSON.stringify(blocco.input) },
      });
      invia('content_block_stop', { index });
    });
    invia('message_delta', { delta: { stop_reason: scambio.motivo, stop_sequence: null }, usage });
    invia('message_stop', {});
    res.end();
  };
  const finto = createServer(gestore);
  chiusure.push(() => {
    finto.closeAllConnections();
    finto.close();
  });
  return { baseURL: await ascolta(finto), richieste };
};
const domanda = {
  messaggi: [
    { ruolo: 'assistant' as const, testo: 'vecchio' },
    { ruolo: 'user' as const, testo: 'Che rischi ho?' },
  ],
  web: false,
  passo: 'Rischi',
  piano: { f: { nome: 'A' } },
  risultati: null,
  aperti: ['Punto'],
};

test('il consulente inoltra testo e proposte e chiude il giro dello strumento', async () => {
  const proposte = [{ azione: 'aggiungi', sezione: 'risk' }];
  const { baseURL, richieste } = await apiFinta([
    {
      blocchi: [
        { type: 'text', text: 'Ecco.' },
        { type: 'tool_use', id: 't1', name: 'proponi_modifiche', input: { proposte } },
      ],
      motivo: 'tool_use',
    },
    { blocchi: [{ type: 'text', text: 'Fine.' }], motivo: 'end_turn' },
  ]);
  const eventi: EventoConsulente[] = [];
  const rispondi = creaConsulente({ apiKey: 'finta', baseURL, modello: 'prova' });
  await rispondi(domanda, (e) => eventi.push(e), new AbortController().signal);
  assert.deepEqual(eventi, [
    { tipo: 'testo', dato: 'Ecco.' },
    { tipo: 'fase', dato: 'Sto preparando le proposte.' },
    { tipo: 'proposte', dato: proposte },
    { tipo: 'testo', dato: '\n\n' },
    { tipo: 'testo', dato: 'Fine.' },
  ]);
  assert.equal(richieste[0].messages.length, 1);
  assert.equal(richieste[0].messages[0].content[1].text, 'Che rischi ho?');
  assert.deepEqual(
    richieste[0].tools.map((t: { name: string }) => t.name),
    ['proponi_modifiche'],
  );
  assert.equal(richieste[1].messages.at(-1).content[0].tool_use_id, 't1');
});

test('un errore dell’API diventa una spiegazione per la persona', async () => {
  const { baseURL } = await apiFinta([]);
  const silenzio = vi.spyOn(console, 'error').mockImplementation(() => {});
  const eventi: EventoConsulente[] = [];
  const rispondi = creaConsulente({ apiKey: 'finta', baseURL, modello: 'prova' });
  await rispondi(domanda, (e) => eventi.push(e), new AbortController().signal);
  silenzio.mockRestore();
  assert.equal(eventi.length, 1);
  assert.match(String(eventi[0]?.dato), /chiave API non è valida/);
});
