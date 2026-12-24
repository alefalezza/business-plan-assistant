import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calc, costoAlternativa, indifferenza } from '../public/modello.js';
import { risultati } from '../public/analisi.js';
import { example, norm } from '../public/dati.js';

const caso = JSON.parse(readFileSync(new URL('./caso-di-prova.json', import.meta.url)));
const g = caso.input.generali;
const p = (x) => x * 100;
const eco = {
  data: g.data,
  open: g.open,
  infp: p(g.infp),
  infc: p(g.infc),
  comm: p(g.comm),
  gcli: g.gcli,
  gfor: g.gfor,
  scorta: g.scorta,
  regime: 'societa',
  ires: p(g.ires),
  irap: p(g.irap),
  unica: p(g.unica),
  mtax: g.mtax,
  iva: 'trim',
  ivaScorta: p(caso.input.iva.scorta),
  acc: p(caso.input.acconti_imposte.percentuale),
  cap: g.cap,
  fin: g.loan,
  tasso: p(g.tasso),
  mesi: g.dur,
  pre: g.pre,
  stag: caso.input.stagionalita.map(p),
  linee: caso.input.linee.map((l) => ({
    p: l.prezzo,
    cv: l.costo_variabile,
    v: l.volume_primo_mese,
    g: p(l.crescita_mensile),
    max: l.volume_massimo,
    c: l.tipo,
    h: l.ore_per_unita,
    iv: p(l.iva_vendite),
    iq: p(l.iva_acquisti),
  })),
  fissi: caso.input.costi_fissi.map((c) => ({ e: c.importo_mensile, da: c.mese_inizio, iva: p(c.iva) })),
  pers: caso.input.personale.map((c) => ({
    q: c.addetti,
    l: c.lordo_annuo,
    o: p(c.oneri),
    da: c.mese_inizio,
  })),
  mob: caso.input.make_or_buy.map((x) => ({
    n: x.attivita,
    s: x.scelta == 'Buy' ? 'Esterno' : 'Interno',
    col: x.collegata_a,
    qt: x.quantita_per_unita,
    da: x.mese_inizio,
    im: p(x.iva_make_correnti),
    ib: p(x.iva_make_investimento_e_buy),
    mi: x.make.investimento,
    an: x.make.anni,
    mf: x.make.fisso_mensile,
    mu: x.make.per_unita,
    ba: x.buy.attivazione,
    bf: x.buy.canone_mensile,
    bu: x.buy.per_unita,
  })),
  inv: caso.input.investimenti.map((c) => ({ e: c.importo, da: c.mese, an: c.anni, iva: p(c.iva) })),
};
const vicino = (a, b, che) => assert.ok(Math.abs(a - b) < 0.01, `${che}: ${a} invece di ${b}`);

const leve = (v) => ({
  p: p(v.vp),
  v: p(v.vv),
  g: p(v.vg),
  cv: p(v.vc),
  f: p(v.vf),
  i: p(v.vi),
  d: v.vm,
  gg: v.vd,
});

const conIva22 = (iva) => ({ ...eco, iva, linee: eco.linee.map((l) => ({ ...l, iv: 22, iq: 22 })) });
const casi = {
  esempio: [eco, caso.attesi],
  'IVA 22% trimestrale': [conIva22('trim'), caso.altri_casi.iva_22_trimestrale.attesi],
  'IVA 22% mensile': [conIva22('mese'), caso.altri_casi.iva_22_mensile.attesi],
  'senza IVA e acconti': [{ ...eco, iva: 'no', acc: 0 }, caso.altri_casi.senza_iva_e_acconti.attesi],
};
for (const [titolo, [e, attesi]] of Object.entries(casi))
  for (const [nome, v] of Object.entries(caso.input.scenari))
    test(`${titolo}, ${nome}: coincide con il foglio di calcolo`, () => {
      const r = calc(e, leve(v));
      const a = attesi[nome];
      const mesi = (k, serie) => {
        assert.equal(serie.length, 36);
        serie.forEach((x, i) => vicino(r.righe[i][k], x, `${k} mese ${i + 1}`));
      };
      mesi('cassa', a.cassa_mensile);
      mesi('ivaVersata', a.versamenti_iva_mensili);
      mesi('posizioneIva', a.posizione_iva_mensile);
      mesi('pagate', a.imposte_versate_mensili);
      mesi('perdita', a.perdita_mensile);
      r.anni.forEach((x, i) => {
        vicino(x.ric, a.ricavi[i], 'ricavi');
        vicino(x.mol, a.ebitda[i], 'ebitda');
        vicino(x.netto, a.utile_netto[i], 'utile');
        vicino(x.tax, a.imposte_competenza[i], 'imposte');
        vicino(x.pareggio, a.ricavi_pareggio[i], 'pareggio');
      });
      vicino(r.min, a.cassa_minima, 'cassa minima');
      assert.equal(r.minM, a.mese_cassa_minima);
    });

test('punti di rottura e peso delle leve coincidono con il foglio', () => {
  const nomi = {
    prezzo: 'p',
    volumi: 'v',
    crescita: 'g',
    costi_variabili: 'cv',
    costi_fissi_personale: 'f',
    investimenti: 'i',
    ritardo_mesi: 'd',
    giorni_incasso: 'gg',
  };
  for (const [e, a] of [
    [eco, caso.rottura.con_iva],
    [{ ...eco, iva: 'no', acc: 0 }, caso.rottura.senza_iva_e_acconti],
  ]) {
    const r = risultati({ eco: e, sc: { worst: leve(caso.input.scenari.worst), best: {} } });
    for (const [n, x] of Object.entries(a.punti_rottura))
      assert.equal(r.rotture.find((y) => y.k == nomi[n]).valore, x, n);
    for (const [n, x] of Object.entries(a.effetto_10_percento))
      vicino(-r.peso.find((y) => y.k == nomi[n]).perdita, x, n);
    for (const [n, x] of Object.entries(a.cassa_minima_singola_variazione_worst))
      vicino(r.singoli.find((y) => y.k == nomi[n]).min, x, n);
  }
});

test('un piano vuoto non produce errori né NaN', () => {
  const r = calc({ linee: [], fissi: [], pers: [], inv: [] });
  assert.equal(r.finale, 0);
  assert.equal(r.utile, null);
});

test('fare o comprare: entra nei conti solo l’opzione scelta', () => {
  const base = {
    open: 1,
    linee: [{ p: 10, cv: 4, v: 100, g: 0 }],
    fissi: [],
    pers: [],
    inv: [],
    cap: 10000,
  };
  const x = { da: 1, mi: 1200, an: 1, mf: 50, mu: 0.5, bf: 0, bu: 2 };
  const con = (s) => calc({ ...base, mob: [{ ...x, s }] });
  assert.equal(con('Da decidere').finale, calc(base).finale);
  // Interno: 1.200 + 36 × (50 + 100 × 0,5) = 4.800. Esterno: 36 × 100 × 2 = 7.200.
  vicino(calc(base).finale - con('Interno').finale, 4800, 'interno');
  vicino(calc(base).finale - con('Esterno').finale, 7200, 'esterno');
  vicino(costoAlternativa(base, x, 'Interno').cassa, 4800, 'confronto interno');
  vicino(costoAlternativa(base, x, 'Esterno').cassa, 7200, 'confronto esterno');
});

test('fare o comprare: le due alternative coincidono con il foglio nei tre scenari', () => {
  const nomi = { 'Worst case': 'worst', 'Caso base': 'base', 'Best case': 'best' };
  for (const a of caso.confronto_make_or_buy) {
    const x = eco.mob.find((y) => y.n == a.attivita),
      sc = leve(caso.input.scenari[nomi[a.scenario]]);
    const i = costoAlternativa(eco, x, 'Interno', sc),
      e = costoAlternativa(eco, x, 'Esterno', sc);
    vicino(i.cassa, a.make_cassa, 'interno, cassa');
    vicino(i.economico, a.make_economico, 'interno, economico');
    vicino(e.cassa, a.buy_cassa, 'esterno, cassa');
    vicino(e.economico, a.buy_economico, 'esterno, economico');
    if (a.volume_indifferenza) vicino(indifferenza(x), a.volume_indifferenza, 'indifferenza');
  }
});

test('l’esempio dell’app dà gli stessi risultati del foglio', () => {
  const P = norm(example());
  for (const s of ['worst', 'base', 'best'])
    vicino(calc(P.eco, P.sc[s]).finale, caso.attesi[s].cassa_mensile[35], s);
});

test('perdita possibile: capitale più debito residuo meno la cassa', () => {
  const eco = { open: 1, linee: [], fissi: [{ e: 100, da: 1 }], pers: [], inv: [], cap: 1000, fin: 5000 };
  const r = calc({ ...eco, tasso: 0, mesi: 60 });
  vicino(r.perdita, 3600, 'il prestito non è una perdita finché resta in cassa');
});
