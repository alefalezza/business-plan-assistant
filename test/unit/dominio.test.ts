import assert from 'node:assert/strict';
import { test } from 'vitest';
import { pianoDiEsempio } from '../../src/shared/contenuti/esempio.ts';
import { analizza } from '../../src/shared/dominio/analisi.ts';
import { calcola } from '../../src/shared/dominio/modello/calcola.ts';
import { applicaRegole, REGOLE } from '../../src/shared/dominio/regole/index.ts';
import { valutaUscita } from '../../src/shared/dominio/uscita.ts';
import { type ChiaveVerifica, valutaVerifiche } from '../../src/shared/dominio/verifiche.ts';
import { nuovoPiano, type Piano } from '../../src/shared/schema/piano.ts';

const superata = (piano: Piano, chiave: ChiaveVerifica) =>
  valutaVerifiche(piano, analizza(piano)).find((v) => v.chiave === chiave)?.superata;
const regola = (piano: Piano, id: string, oggi?: string) =>
  applicaRegole(piano, analizza(piano), oggi).find((e) => e.id === id)?.superata;

test('un piano vuoto non supera nessuna verifica', () => {
  const piano = nuovoPiano();
  assert.deepEqual(
    valutaVerifiche(piano, analizza(piano)).map((v) => v.superata),
    [false, false, false],
  );
});

test('verifica della domanda: conta la soglia fissata', () => {
  const piano = pianoDiEsempio();
  assert.equal(superata(piano, 'domanda'), true);
  piano.m.esito = 4;
  assert.equal(superata(piano, 'domanda'), false);
});

test('verifica dei conti: il worst case non deve reggere, ma serve una soglia che scatti in tempo', () => {
  const piano = pianoDiEsempio();
  piano.sc.worst.g = -20; // nell'esempio il -30% da solo finisce la cassa
  assert.ok(analizza(piano).worst.cassaMinima < 0);
  piano.sc.piano = 'Rinvio l’assunzione, disdico il magazzino e chiudo con i fornitori.';
  assert.equal(superata(piano, 'conti'), true);
  const nonBasta = (motivo: string, cambia: (p: Piano) => void) => {
    const copia = structuredClone(piano);
    cambia(copia);
    assert.equal(valutaUscita(copia, analizza(copia)).superata, false, motivo);
  };
  nonBasta('soglia assente', (p) => {
    p.sc.fermo = null;
  });
  nonBasta('scatta dopo la perdita massima', (p) => {
    p.sc.fermo = 0;
  });
  nonBasta('scatta anche nel caso base', (p) => {
    p.sc.fermo = 25000;
  });
  nonBasta('azione non scritta', (p) => {
    p.sc.piano = '';
  });
});

test('un solo imprevisto che finisce la cassa è critico', () => {
  const piano = pianoDiEsempio();
  assert.equal(regola(piano, 'un-solo-imprevisto'), false);
  assert.equal(superata(piano, 'conti'), false);
  piano.sc.worst.g = -20;
  assert.equal(regola(piano, 'un-solo-imprevisto'), true);
});

test('punti di rottura: il valore trovato rompe il piano, quello prima no', () => {
  const piano = pianoDiEsempio();
  const { rotture, pesi } = analizza(piano);
  for (const { leva, valore } of rotture) {
    if (valore === null) continue;
    const cassaMinima = (x: number) => calcola(piano.eco, { [leva.chiave]: x }).cassaMinima;
    assert.ok(cassaMinima(valore) < 0, leva.nome);
    assert.ok(cassaMinima(valore - Math.sign(valore)) >= 0, leva.nome);
  }
  assert.equal(pesi[0]?.leva.chiave, 'p');
});

test('proseguire senza superare la verifica richiede un motivo', () => {
  const piano = pianoDiEsempio();
  piano.ver.conti.d = 'Proseguo';
  assert.equal(regola(piano, 'prosegui-senza-conti'), false);
  piano.ver.conti.q = 'Ho un socio pronto a coprire la differenza.';
  assert.equal(regola(piano, 'prosegui-senza-conti'), true);
});

test('le scadenze dipendono dalla data passata, non da quella del computer', () => {
  const piano = pianoDiEsempio();
  assert.equal(regola(piano, 'prove-scadute', '2027-01-31'), true);
  assert.equal(regola(piano, 'prove-scadute', '2027-02-01'), false);
});

test('ogni regola ha un identificativo unico', () => {
  assert.equal(new Set(REGOLE.map((r) => r.id)).size, REGOLE.length);
});
