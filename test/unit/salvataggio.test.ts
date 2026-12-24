import assert from 'node:assert/strict';
import { afterEach, beforeEach, test, vi } from 'vitest';
import { pianoDiEsempio } from '../../src/shared/contenuti/esempio.ts';
import type { EventoConsulente } from '../../src/shared/protocollo.ts';
import { nuovoPiano, type Piano } from '../../src/shared/schema/piano.ts';
import { creaConversazione } from '../../src/web/consulente/conversazione.ts';
import { ErroreConflitto, type TrasportoPiani } from '../../src/web/salvataggio/api.ts';
import { creaCoda } from '../../src/web/salvataggio/coda.ts';
import { creaAvvisi } from '../../src/web/stato/avvisi.ts';
import { creaStore } from '../../src/web/stato/store.ts';

/** Server finto, con le stesse regole sulle versioni di quello vero. */
const creaServer = () => {
  const righe = new Map<string, { piano: Piano; versione: number }>();
  const server = {
    guasto: false,
    righe,
    trasporto: {
      async salva(piano, versione) {
        if (server.guasto) throw new Error('rete');
        const riga = righe.get(piano.id);
        if (riga && riga.versione !== versione) throw new ErroreConflitto(structuredClone(riga));
        righe.set(piano.id, { piano: structuredClone(piano), versione: versione + 1 });
        return versione + 1;
      },
      async elimina(id) {
        if (server.guasto) throw new Error('rete');
        righe.delete(id);
      },
      inviabileAllaChiusura: () => true,
    } satisfies TrasportoPiani as TrasportoPiani,
  };
  return server;
};
const crea = () => {
  const server = creaServer();
  const coda = creaCoda({ trasporto: server.trasporto, alCambio: () => {} });
  const store = creaStore({ coda, iniziale: pianoDiEsempio() });
  const nuovo = (nome: string) => {
    const piano = nuovoPiano();
    piano.f.nome = nome;
    store.aggiungi(piano);
    return piano;
  };
  const rinomina = (piano: Piano, nome: string) =>
    store.modifica(piano, () => {
      piano.f.nome = nome;
    });
  const salvato = (piano: Piano) => server.righe.get(piano.id)?.piano.f.nome;
  return { server, coda, store, nuovo, rinomina, salvato };
};
const passano = (ms: number) => vi.advanceTimersByTimeAsync(ms);

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

test('più modifiche ravvicinate diventano un solo salvataggio', async () => {
  const { server, store, nuovo, rinomina, salvato } = crea();
  const salva = vi.spyOn(server.trasporto, 'salva');
  const a = nuovo('A');
  rinomina(a, 'A2');
  rinomina(a, 'A3');
  assert.equal(store.salvataggio, 'in corso');
  await passano(600);
  assert.equal(salva.mock.calls.length, 1);
  assert.equal(salvato(a), 'A3');
  assert.equal(store.salvataggio, 'salvato');
});

test('un salvataggio fallito si ritenta anche dopo aver cambiato piano', async () => {
  const { server, store, nuovo, rinomina, salvato } = crea();
  const a = nuovo('A');
  await passano(600);
  server.guasto = true;
  rinomina(a, 'A modificato');
  const b = nuovo('B');
  await passano(700);
  assert.equal(store.salvataggio, 'errore');
  server.guasto = false;
  await passano(5000);
  assert.equal(salvato(a), 'A modificato');
  assert.equal(salvato(b), 'B');
  assert.equal(store.salvataggio, 'salvato');
});

test('una modifica arrivata durante l’invio viene salvata subito dopo', async () => {
  const { server, nuovo, rinomina, salvato } = crea();
  const { salva } = server.trasporto;
  server.trasporto.salva = async (...a) => {
    const versione = await salva(...a);
    await new Promise((ok) => setTimeout(ok, 2000));
    return versione;
  };
  const a = nuovo('A');
  await passano(700);
  rinomina(a, 'A2');
  await passano(10_000);
  assert.equal(salvato(a), 'A2');
});

test('un’eliminazione fallita si ritenta, e si può annullare', async () => {
  const { server, store, nuovo, salvato } = crea();
  const a = nuovo('A');
  await passano(600);
  server.guasto = true;
  store.elimina(pianoDiEsempio);
  await passano(10);
  assert.equal(salvato(a), 'A');
  server.guasto = false;
  await passano(5000);
  assert.equal(salvato(a), undefined);

  const b = nuovo('B');
  await passano(600);
  const annulla = store.elimina(pianoDiEsempio);
  await passano(10);
  assert.equal(salvato(b), undefined);
  annulla();
  await passano(600);
  assert.equal(salvato(b), 'B');
});

test('due schede sullo stesso piano: il conflitto si vede e decide la persona', async () => {
  for (const tieni of ['locale', 'remoto'] as const) {
    const { server, store, nuovo, rinomina, salvato } = crea();
    const a = nuovo('A');
    await passano(600);
    const altra = structuredClone(a);
    altra.f.nome = 'Altra scheda';
    await server.trasporto.salva(altra, 1);
    rinomina(a, 'Questa scheda');
    await passano(600);
    assert.equal(store.salvataggio, 'conflitto');
    assert.equal(salvato(a), 'Altra scheda');
    store.risolviConflitto(tieni);
    await passano(600);
    const atteso = tieni === 'locale' ? 'Questa scheda' : 'Altra scheda';
    assert.equal(salvato(a), atteso);
    assert.equal(store.piano.f.nome, atteso);
    assert.equal(store.salvataggio, 'salvato');
    rinomina(a, 'Dopo');
    await passano(600);
    assert.equal(salvato(a), 'Dopo');
  }
});

test('alla chiusura della pagina si invia ciò che è in attesa e si avvisa se è a rischio', async () => {
  const { server, coda, nuovo, rinomina, salvato } = crea();
  const a = nuovo('A');
  assert.equal(coda.allaChiusura(), false);
  await passano(0);
  assert.equal(salvato(a), 'A');
  server.guasto = true;
  rinomina(a, 'A2');
  await passano(700);
  assert.equal(coda.allaChiusura(), true);
});

const conConsulente = (eventi: EventoConsulente[]) => {
  const base = crea();
  let sblocca = () => {};
  const attesa = new Promise<void>((ok) => {
    sblocca = ok;
  });
  const avvisi = creaAvvisi(() => {});
  const conversazione = creaConversazione({
    store: base.store,
    avvisi,
    ridisegna: () => {},
    chiedi: async function* () {
      await attesa;
      yield* eventi;
    },
  });
  return { ...base, avvisi, conversazione, sblocca };
};

test('la risposta dell’IA si salva anche se intanto si apre un altro piano', async () => {
  const { server, nuovo, conversazione, sblocca } = conConsulente([{ tipo: 'testo', dato: 'Ecco.' }]);
  const a = nuovo('A');
  const risposta = conversazione.chiedi('Che ne pensi?');
  nuovo('B');
  assert.equal(conversazione.inArrivo, null);
  sblocca();
  await risposta;
  await passano(600);
  assert.deepEqual(
    server.righe.get(a.id)?.piano.chat.map((m) => m.t),
    ['Che ne pensi?', 'Ecco.'],
  );
});

test('una domanda senza risposta torna nel campo di testo', async () => {
  const { nuovo, conversazione, avvisi, sblocca } = conConsulente([{ tipo: 'errore', dato: 'Riprova.' }]);
  const a = nuovo('A');
  conversazione.scrivi('Domanda');
  conversazione.invia();
  assert.equal(conversazione.bozza, '');
  sblocca();
  await passano(0);
  assert.equal(conversazione.bozza, 'Domanda');
  assert.deepEqual(a.chat, []);
  assert.equal(avvisi.corrente?.testo, 'Riprova.');
});
