import test from 'node:test';
import assert from 'node:assert/strict';
import { calc } from '../public/modello.js';
import { blank, example, norm } from '../public/dati.js';
import { controlli, daVerificare } from '../public/controlli.js';
import { meseLimite, verifiche } from '../public/verifiche.js';
import { verifica } from '../public/consulente.js';

const risultati = (P) => ({
  base: calc(P.eco, {}),
  worst: calc(P.eco, P.sc.worst),
  best: calc(P.eco, P.sc.best),
  ok: P.eco.linee.some((l) => l.p > 0 && l.v > 0),
});
const esito = (P, k) => verifiche(P, risultati(P)).find((x) => x.k == k);

test('un piano salvato con la versione precedente si apre senza perdere dati', () => {
  const v = example();
  v.id = 'vecchio';
  for (const k of ['ob', 'ver', 'crit', 'ia']) delete v[k];
  for (const k of ['vende', 'richiesta']) delete v.f[k];
  for (const k of ['prova', 'soglia', 'esito']) delete v.m[k];
  delete v.sc.piano;
  v.hyp.forEach((x) => (delete x.e, delete x.f));
  v.risk.forEach((x) => delete x.a);
  const P = norm(JSON.parse(JSON.stringify(v)));
  assert.equal(P.f.nome, 'Orto in Cassetta');
  assert.equal(P.hyp[2].s, 'Confermata');
  assert.equal(P.hyp[2].e, 'Ipotesi');
  assert.equal(P.ob.perdita, null);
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

test('verifica dei conti: nel worst case serve un piano', () => {
  const P = norm(example());
  assert.ok(meseLimite(P, risultati(P)) > 0);
  assert.equal(esito(P, 'conti').ok, false);
  P.sc.piano = 'Rinvio l’assunzione e mi fermo se la cassa scende sotto 10.000 €.';
  assert.equal(esito(P, 'conti').ok, true);
  P.ob.perdita = 20000; // superata già nel caso base: il piano per il worst case non basta
  assert.equal(esito(P, 'conti').ok, false);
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
