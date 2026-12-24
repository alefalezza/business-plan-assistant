import test from 'node:test';
import assert from 'node:assert/strict';
import { calc } from '../public/modello.js';
import { risultati } from '../public/analisi.js';
import { blank, example, norm } from '../public/dati.js';
import { controlli, daVerificare } from '../public/controlli.js';
import { uscita, verifiche } from '../public/verifiche.js';
import { verifica } from '../public/consulente.js';

const esito = (P, k) => verifiche(P, risultati(P)).find((x) => x.k == k);

test('un piano salvato con la versione precedente si apre senza perdere dati', () => {
  const v = example();
  v.id = 'vecchio';
  for (const k of ['ob', 'ver', 'crit', 'ia']) delete v[k];
  for (const k of ['vende', 'richiesta']) delete v.f[k];
  for (const k of ['prova', 'soglia', 'esito', 'stop', 'costo', 'entro', 'sblocca']) delete v.m[k];
  delete v.sc.piano;
  delete v.sc.fermo;
  for (const k of ['iva', 'ivaScorta', 'acc']) delete v.eco[k];
  v.eco.linee.forEach((x) => (delete x.iv, delete x.iq));
  v.hyp.forEach((x) => ['e', 'f', 'x', 'da', 'co', 'sb', 'se'].forEach((k) => delete x[k]));
  v.risk.forEach((x) => delete x.a);
  const P = norm(JSON.parse(JSON.stringify(v)));
  assert.equal(P.f.nome, 'Orto in Cassetta');
  assert.equal(P.hyp[2].s, 'Confermata');
  assert.equal(P.hyp[2].e, 'Ipotesi');
  assert.equal(P.ob.perdita, null);
  assert.equal(P.eco.iva, '');
  assert.equal(risultati(P).base.creditoIva, 0);
  assert.ok(controlli(P, risultati(P)).some((x) => !x.ok && x.t == 'IVA da scegliere'));
  assert.equal(P.ver.conti.d, 'Da decidere');
  assert.ok(controlli(P, risultati(P)).length > 0);
  assert.deepEqual(norm(JSON.parse(JSON.stringify(P))), P);
});

test('un piano vuoto non supera nessuna verifica', () => {
  const P = blank();
  assert.deepEqual(
    verifiche(P, risultati(P)).map((x) => x.ok),
    [false, false, false],
  );
});

test('verifica della domanda: conta la soglia fissata', () => {
  const P = norm(example());
  assert.equal(esito(P, 'domanda').ok, true);
  P.m.esito = 4;
  assert.equal(esito(P, 'domanda').ok, false);
});

test('verifica dei conti: il worst case non deve reggere, ma serve una soglia che scatti in tempo', () => {
  const P = norm(example());
  P.sc.worst.g = -20; // nell'esempio il -30% da solo finisce la cassa
  assert.ok(risultati(P).worst.min < 0);
  P.sc.piano = 'Rinvio l’assunzione, disdico il magazzino e chiudo con i fornitori.';
  assert.equal(esito(P, 'conti').ok, true);
  const prova = (k, v, testo) => {
    const Q = structuredClone(P);
    (k == 'perdita' ? Q.ob : Q.sc)[k] = v;
    assert.equal(uscita(Q, risultati(Q)).ok, false, testo);
  };
  prova('fermo', null, 'soglia assente');
  prova('fermo', 0, 'scatta dopo la perdita massima');
  prova('fermo', 25000, 'scatta anche nel caso base');
  prova('piano', '', 'azione non scritta');
});

test('un solo imprevisto che finisce la cassa è critico', () => {
  const P = norm(example()),
    critico = () =>
      controlli(P, risultati(P)).some((x) => !x.ok && x.t == 'Basta un solo imprevisto a finire la cassa');
  assert.equal(critico(), true);
  assert.equal(esito(P, 'conti').ok, false);
  P.sc.worst.g = -20;
  assert.equal(critico(), false);
});

test('punti di rottura: il valore trovato rompe il piano, quello prima no', () => {
  const P = norm(example()),
    R = risultati(P);
  for (const { k, valore } of R.rotture) {
    if (valore === null) continue;
    const min = (x) => calc(P.eco, { [k]: x }).min;
    assert.ok(min(valore) < 0, k);
    assert.ok(min(valore - Math.sign(valore)) >= 0, k);
  }
  assert.equal(R.peso[0].k, 'p');
});

test('proseguire senza superare la verifica richiede un motivo', () => {
  const P = norm(example()),
    critico = () =>
      controlli(P, risultati(P)).some((x) => !x.ok && x.t == 'Prosegui con una verifica non superata');
  P.ver.conti.d = 'Proseguo';
  assert.equal(critico(), true);
  P.ver.conti.q = 'Ho un socio pronto a coprire la differenza.';
  assert.equal(critico(), false);
});

test('ciò che propone l’IA entra come ipotesi', () => {
  const p = (sezione, azione, campi, riferimento = '') =>
    verifica({
      azione,
      sezione,
      riferimento,
      perche: '',
      campi: Object.entries(campi).map(([campo, valore]) => ({ campo, valore })),
    });
  const h = p('hyp', 'aggiungi', { n: 'Il mercato cresce', e: 'Fatto', s: 'Confermata' });
  assert.equal(h.voce.e, 'Ipotesi');
  assert.equal(h.voce.s, undefined);
  assert.equal(p('crit', 'aggiungi', { n: 'Costa troppo', c: 'Cliente' }).voce.c, 'Simulazione IA');
  assert.equal(p('hyp', 'modifica', { e: 'Fatto' }, 'x'), null);
  assert.equal(p('campo', 'modifica', { valore: '1' }, 'ob.perdita'), null);
  const P = norm({ ...example(), ia: { 'm.potenziali': true, 'x.y': true }, comp: [{ n: 'A', ia: true }] });
  assert.deepEqual(daVerificare(P), [['comp', 0], ['m.potenziali']]);
});
