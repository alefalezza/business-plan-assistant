import assert from 'node:assert/strict';
import { test } from 'vitest';
import { pianoDiEsempio } from '../../src/shared/contenuti/esempio.ts';
import { analizza } from '../../src/shared/dominio/analisi.ts';
import type { ChiaveLeva } from '../../src/shared/dominio/leve.ts';
import { costoAlternativa, quantitaDiPariCosto } from '../../src/shared/dominio/makeOrBuy.ts';
import { calcola } from '../../src/shared/dominio/modello/calcola.ts';
import type { DatiEconomici, Mese } from '../../src/shared/dominio/modello/tipi.ts';
import type { Voce } from '../../src/shared/schema/sezioni.ts';
import caso from '../caso-di-prova.json' with { type: 'json' };

const g = caso.input.generali;
const p = (x: number) => x * 100;
const eco: DatiEconomici = {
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
    c: l.tipo as 'Prodotto' | 'Servizio',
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
    s: x.scelta === 'Buy' ? ('Esterno' as const) : ('Interno' as const),
    col: x.collegata_a as Voce<'mob'>['col'],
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
const vicino = (a: number | null | undefined, b: number, che: string) =>
  assert.ok(typeof a === 'number' && Math.abs(a - b) < 0.01, `${che}: ${a} invece di ${b}`);

const leve = (v: Record<'vp' | 'vv' | 'vg' | 'vc' | 'vf' | 'vi' | 'vm' | 'vd', number>) => ({
  p: p(v.vp),
  v: p(v.vv),
  g: p(v.vg),
  cv: p(v.vc),
  f: p(v.vf),
  i: p(v.vi),
  d: v.vm,
  gg: v.vd,
});

const conIva22 = (iva: 'trim' | 'mese'): DatiEconomici => ({
  ...eco,
  iva,
  linee: eco.linee.map((l) => ({ ...l, iv: 22, iq: 22 })),
});
type Attesi = typeof caso.attesi;
const casi: Record<string, [DatiEconomici, Attesi]> = {
  esempio: [eco, caso.attesi],
  'IVA 22% trimestrale': [conIva22('trim'), caso.altri_casi.iva_22_trimestrale.attesi],
  'IVA 22% mensile': [conIva22('mese'), caso.altri_casi.iva_22_mensile.attesi],
  'senza IVA e acconti': [{ ...eco, iva: 'no', acc: 0 }, caso.altri_casi.senza_iva_e_acconti.attesi],
};
for (const [titolo, [e, attesi]] of Object.entries(casi))
  for (const [nome, v] of Object.entries(caso.input.scenari))
    test(`${titolo}, ${nome}: coincide con il foglio di calcolo`, () => {
      const r = calcola(e, leve(v));
      const a = attesi[nome as keyof Attesi];
      const mesi = (k: keyof Mese, serie: number[]) => {
        assert.equal(serie.length, 36);
        for (const [i, x] of serie.entries()) vicino(r.mesi[i]?.[k], x, `${k} mese ${i + 1}`);
      };
      mesi('cassa', a.cassa_mensile);
      mesi('ivaVersata', a.versamenti_iva_mensili);
      mesi('posizioneIva', a.posizione_iva_mensile);
      mesi('impostePagate', a.imposte_versate_mensili);
      mesi('perdita', a.perdita_mensile);
      r.anni.forEach((x, i) => {
        vicino(x.ricavi, a.ricavi[i] as number, 'ricavi');
        vicino(x.margineOperativo, a.ebitda[i] as number, 'ebitda');
        vicino(x.utileNetto, a.utile_netto[i] as number, 'utile');
        vicino(x.imposte, a.imposte_competenza[i] as number, 'imposte');
        vicino(x.ricaviPareggio, a.ricavi_pareggio[i] as number, 'pareggio');
      });
      vicino(r.cassaMinima, a.cassa_minima, 'cassa minima');
      assert.equal(r.meseCassaMinima, a.mese_cassa_minima);
    });

test('punti di rottura e peso delle leve coincidono con il foglio', () => {
  const nomi: Record<string, ChiaveLeva> = {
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
  ] as [DatiEconomici, typeof caso.rottura.con_iva][]) {
    const r = analizza({
      eco: e,
      sc: { worst: leve(caso.input.scenari.worst), best: leve(caso.input.scenari.best) },
    });
    for (const [n, x] of Object.entries(a.punti_rottura))
      assert.equal(r.rotture.find((y) => y.leva.chiave === nomi[n])?.valore, x, n);
    for (const [n, x] of Object.entries(a.effetto_10_percento))
      vicino(-(r.pesi.find((y) => y.leva.chiave === nomi[n])?.cassaPersa ?? Number.NaN), x, n);
    for (const [n, x] of Object.entries(a.cassa_minima_singola_variazione_worst))
      vicino(r.imprevisti.find((y) => y.leva.chiave === nomi[n])?.cassaMinima, x, n);
  }
});

test('un piano vuoto non produce errori né NaN', () => {
  const r = calcola({ linee: [], fissi: [], pers: [], inv: [] });
  assert.equal(r.cassaFinale, 0);
  assert.equal(r.primoAnnoInUtile, null);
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
  const con = (s: Voce<'mob'>['s']) => calcola({ ...base, mob: [{ ...x, s }] });
  assert.equal(con('Da decidere').cassaFinale, calcola(base).cassaFinale);
  // Interno: 1.200 + 36 × (50 + 100 × 0,5) = 4.800. Esterno: 36 × 100 × 2 = 7.200.
  vicino(calcola(base).cassaFinale - con('Interno').cassaFinale, 4800, 'interno');
  vicino(calcola(base).cassaFinale - con('Esterno').cassaFinale, 7200, 'esterno');
  vicino(costoAlternativa(base, x, 'Interno').cassa, 4800, 'confronto interno');
  vicino(costoAlternativa(base, x, 'Esterno').cassa, 7200, 'confronto esterno');
});

test('fare o comprare: le due alternative coincidono con il foglio nei tre scenari', () => {
  const nomi: Record<string, 'worst' | 'base' | 'best'> = {
    'Worst case': 'worst',
    'Caso base': 'base',
    'Best case': 'best',
  };
  for (const a of caso.confronto_make_or_buy) {
    const x = eco.mob?.find((y) => y.n === a.attivita);
    const scenario = nomi[a.scenario];
    assert.ok(x && scenario);
    const sc = leve(caso.input.scenari[scenario]);
    const i = costoAlternativa(eco, x, 'Interno', sc),
      e = costoAlternativa(eco, x, 'Esterno', sc);
    vicino(i.cassa, a.make_cassa, 'interno, cassa');
    vicino(i.economico, a.make_economico, 'interno, economico');
    vicino(e.cassa, a.buy_cassa, 'esterno, cassa');
    vicino(e.economico, a.buy_economico, 'esterno, economico');
    if (a.volume_indifferenza) vicino(quantitaDiPariCosto(x), a.volume_indifferenza, 'indifferenza');
  }
});

test('l’esempio dell’app dà gli stessi risultati del foglio', () => {
  const P = pianoDiEsempio();
  for (const s of ['worst', 'base', 'best'] as const)
    vicino(
      calcola(P.eco, s === 'base' ? {} : P.sc[s]).cassaFinale,
      caso.attesi[s].cassa_mensile[35] as number,
      s,
    );
});

test('perdita possibile: capitale più debito residuo meno la cassa', () => {
  const eco = { open: 1, linee: [], fissi: [{ e: 100, da: 1 }], pers: [], inv: [], cap: 1000, fin: 5000 };
  const r = calcola({ ...eco, tasso: 0, mesi: 60 });
  vicino(r.perditaMassima, 3600, 'il prestito non è una perdita finché resta in cassa');
});
