import assert from 'node:assert/strict';
import { test } from 'vitest';
import { pianoDiEsempio } from '../../src/shared/contenuti/esempio.ts';
import { analizza } from '../../src/shared/dominio/analisi.ts';
import { nuovoPiano } from '../../src/shared/schema/piano.ts';
import { leggiPropostaSalvata, type Proposta } from '../../src/shared/schema/proposte.ts';
import { nuovaVoce } from '../../src/shared/schema/sezioni.ts';
import { scalaCassa } from '../../src/web/componenti/scala.ts';
import { applicaProposta } from '../../src/web/consulente/applica.ts';
import { contiInCsv, importaPiano, nomeFile } from '../../src/web/esportazione.ts';

const proposta = (p: object) => leggiPropostaSalvata({ perche: '', riferimento: '', ...p }) as Proposta;

test('annullare una proposta non tocca le modifiche fatte nel frattempo', () => {
  const piano = pianoDiEsempio();
  const annulla = applicaProposta(
    piano,
    proposta({ sezione: 'campo', azione: 'modifica', riferimento: 'f.idea', voce: { valore: 'Nuova' } }),
  );
  assert.equal(piano.f.idea, 'Nuova');
  assert.equal(piano.ia['f.idea'], true);
  piano.f.nome = 'Scritto dopo';
  annulla?.();
  assert.match(piano.f.idea, /^Cassette settimanali/);
  assert.equal(piano.ia['f.idea'], undefined);
  assert.equal(piano.f.nome, 'Scritto dopo');
});

test('annullare non cancella un campo riscritto a mano', () => {
  const piano = pianoDiEsempio();
  const annulla = applicaProposta(
    piano,
    proposta({ sezione: 'campo', azione: 'modifica', riferimento: 'eco.cap', voce: { valore: 1000 } }),
  );
  piano.eco.cap = 2000;
  annulla?.();
  assert.equal(piano.eco.cap, 2000);
});

test('una voce aggiunta sostituisce quella vuota e l’annullamento la rimette', () => {
  const piano = nuovoPiano();
  const vuota = piano.eco.linee[0];
  const annulla = applicaProposta(
    piano,
    proposta({ sezione: 'linee', azione: 'aggiungi', voce: { n: 'Corso', p: 50 } }),
  );
  assert.deepEqual(piano.eco.linee, [{ ...nuovaVoce('linee'), n: 'Corso', p: 50, ia: true }]);
  annulla?.();
  assert.deepEqual(piano.eco.linee, [vuota]);
});

test('una voce si aggiorna per nome, un campo alla volta', () => {
  const piano = pianoDiEsempio();
  const [rischio] = piano.risk;
  assert.ok(rischio);
  const prima = { ...rischio };
  const cambia = { sezione: 'risk', azione: 'modifica', voce: { q: 'Nuova contromisura' } };
  const annulla = applicaProposta(piano, proposta({ ...cambia, riferimento: ` ${rischio.n.toUpperCase()}` }));
  assert.deepEqual(rischio, { ...prima, q: 'Nuova contromisura', ia: true });
  rischio.i = '1';
  annulla?.();
  assert.deepEqual(rischio, { ...prima, i: '1' });
  assert.equal(applicaProposta(piano, proposta({ ...cambia, riferimento: 'Non esiste' })), null);
});

test('conti mensili in CSV: tre scenari per 36 mesi, con la virgola decimale', () => {
  const righe = contiInCsv(analizza(pianoDiEsempio())).split('\r\n');
  assert.equal(righe.length, 1 + 3 * 36);
  assert.ok(righe[0]?.startsWith('\ufeffScenario;Mese;Unità;Ricavi;'));
  assert.ok(righe.slice(1).every((r) => r.split(';').length === 18 && !r.includes('.')));
});

test('una copia caricata diventa un piano nuovo', () => {
  const originale = pianoDiEsempio();
  const copia = importaPiano(JSON.stringify(originale));
  assert.notEqual(copia.id, originale.id);
  assert.deepEqual(copia.eco, originale.eco);
  assert.throws(() => importaPiano('{}'));
  assert.throws(() => importaPiano('non è JSON'));
  assert.equal(nomeFile('Caffè & Più'), 'caffe-piu');
});

test('l’asse del grafico contiene tutti i valori e passa dallo zero', () => {
  const { basso, alto, linee } = scalaCassa([-104_145, 79_642, 137_894]);
  assert.ok(basso <= -104_145 && alto >= 137_894);
  assert.ok(linee.some((x) => Math.abs(x) < 1e-6));
  assert.ok(linee.length <= 8);
});
