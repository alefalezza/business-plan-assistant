import assert from 'node:assert/strict';
import { test } from 'vitest';
import { pianoDiEsempio } from '../../src/shared/contenuti/esempio.ts';
import { analizza } from '../../src/shared/dominio/analisi.ts';
import { daVerificare } from '../../src/shared/dominio/daVerificare.ts';
import { applicaRegole } from '../../src/shared/dominio/regole/index.ts';
import { leggiPiano } from '../../src/shared/schema/piano.ts';
import { leggiPropostaDelModello } from '../../src/shared/schema/proposte.ts';

// biome-ignore lint/suspicious/noExplicitAny: qui si costruiscono apposta dati non validi
type Grezzo = any;
const copia = (x: unknown): Grezzo => JSON.parse(JSON.stringify(x));
const togli = (oggetto: Grezzo, ...chiavi: string[]) => {
  for (const k of chiavi) delete oggetto[k];
};

test('un piano salvato prima delle versioni si apre senza perdere dati', () => {
  const vecchio = copia(pianoDiEsempio());
  vecchio.id = 'vecchio';
  togli(vecchio, 'schemaVersion', 'ob', 'ver', 'crit', 'ia');
  togli(vecchio.f, 'vende', 'richiesta');
  togli(vecchio.m, 'prova', 'soglia', 'esito', 'stop', 'costo', 'entro', 'sblocca');
  togli(vecchio.sc, 'piano', 'fermo');
  togli(vecchio.eco, 'iva', 'ivaScorta', 'acc');
  for (const x of vecchio.eco.linee) togli(x, 'iv', 'iq');
  for (const x of vecchio.hyp) togli(x, 'e', 'f', 'x', 'da', 'co', 'sb', 'se');
  for (const x of vecchio.risk) togli(x, 'a');

  const piano = leggiPiano(vecchio);
  assert.equal(piano.id, 'vecchio');
  assert.equal(piano.f.nome, 'Orto in Cassetta');
  assert.equal(piano.hyp[2]?.s, 'Confermata');
  assert.equal(piano.hyp[2]?.e, 'Ipotesi');
  assert.equal(piano.ob.perdita, null);
  assert.equal(piano.eco.iva, '');
  assert.equal(piano.ver.conti.d, 'Da decidere');
  assert.equal(analizza(piano).base.creditoIvaMassimo, 0);
  const iva = applicaRegole(piano, analizza(piano)).find((e) => e.id === 'regime-iva');
  assert.equal(iva?.superata, false);
  assert.deepEqual(leggiPiano(copia(piano)), piano);
});

test('dati senza senso danno sempre un piano valido', () => {
  for (const dati of [null, 'testo', 3, [], { f: 1, eco: 'x', chat: {}, comp: ['a', null, 3] }]) {
    const piano = leggiPiano(dati);
    assert.equal(piano.f.nome, '');
    assert.equal(analizza(piano).base.cassaFinale, 0);
  }
});

test('un file importato non può inserire valori non validi con una proposta già pronta', () => {
  const malevolo = '"><img src=x onerror=alert(1)>';
  const proposta = (sezione: string, riferimento: string, voce: unknown) => ({
    azione: 'modifica',
    sezione,
    riferimento,
    perche: '',
    voce,
  });
  const piano = leggiPiano({
    ...copia(pianoDiEsempio()),
    chat: [
      {
        r: 'a',
        t: '',
        prop: [
          proposta('campo', 'eco.cap', { valore: malevolo }),
          proposta('campo', 'ob.perdita', { valore: 1 }),
          proposta('campo', '__proto__.x', { valore: 1 }),
          proposta('linee', 'Cassetta piccola', 'non un oggetto'),
          proposta('linee', 'Cassetta piccola', { p: malevolo, sconosciuto: 1 }),
          { ...proposta('campo', 'eco.cap', { valore: 5000 }), st: 'ok' },
        ],
      },
    ],
  });
  assert.deepEqual(piano.chat[0]?.prop, [{ ...proposta('campo', 'eco.cap', { valore: 5000 }), st: 'ok' }]);
});

test('ciò che propone l’IA entra come ipotesi', () => {
  const leggi = (sezione: string, azione: string, campi: Record<string, string>, riferimento = '') =>
    leggiPropostaDelModello({
      azione,
      sezione,
      riferimento,
      perche: '',
      campi: Object.entries(campi).map(([campo, valore]) => ({ campo, valore })),
    })?.voce;
  assert.deepEqual(leggi('hyp', 'aggiungi', { n: 'Il mercato cresce', e: 'Fatto', s: 'Confermata' }), {
    n: 'Il mercato cresce',
    e: 'Ipotesi',
  });
  assert.deepEqual(leggi('crit', 'aggiungi', { n: 'Costa troppo', c: 'Cliente' }), {
    n: 'Costa troppo',
    e: 'Ipotesi',
    c: 'Simulazione IA',
  });
  assert.equal(leggi('hyp', 'modifica', { e: 'Fatto' }, 'x'), undefined);
  assert.equal(leggi('campo', 'modifica', { valore: '1' }, 'ob.perdita'), undefined);
  assert.deepEqual(leggi('campo', 'modifica', { valore: '1.234,5 €' }, 'eco.cap'), { valore: 1234.5 });
});

test('si ricorda che cosa la persona deve ancora verificare', () => {
  const piano = leggiPiano({ ia: { 'm.potenziali': true, 'x.y': true }, comp: [{ n: 'A', ia: true }] });
  assert.deepEqual(
    daVerificare(piano).map((x) => (x.tipo === 'campo' ? x.percorso : x.voce.n)),
    ['A', 'm.potenziali'],
  );
});
