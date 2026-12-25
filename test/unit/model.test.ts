import assert from 'node:assert/strict';
import { test } from 'vitest';
import { examplePlan } from '../../src/shared/content/example.ts';
import { analyze } from '../../src/shared/domain/analysis.ts';
import type { LeverKey } from '../../src/shared/domain/levers.ts';
import { alternativeCost, breakEvenQuantity } from '../../src/shared/domain/makeOrBuy.ts';
import { calculate } from '../../src/shared/domain/model/calculate.ts';
import type { EconomicInputs, Month } from '../../src/shared/domain/model/types.ts';
import type { Item } from '../../src/shared/schema/sections.ts';
import fixture from '../reference-case.json' with { type: 'json' };

const g = fixture.input.generali;
const p = (x: number) => x * 100;
const LINKED_TO: Record<string, Item<'makeOrBuy'>['linkedTo']> = {
  Tutte: 'all',
  Prodotti: 'products',
  Servizi: 'services',
};
const economics: EconomicInputs = {
  startMonth: g.data,
  salesStartMonth: g.open,
  priceInflation: p(g.infp),
  costInflation: p(g.infc),
  salesCommission: p(g.comm),
  collectionDays: g.gcli,
  paymentDays: g.gfor,
  initialStock: g.scorta,
  taxRegime: 'corporate',
  ires: p(g.ires),
  irap: p(g.irap),
  flatTaxRate: p(g.unica),
  taxBalanceMonth: g.mtax,
  vatRegime: 'quarterly',
  stockVat: p(fixture.input.iva.scorta),
  taxAdvance: p(fixture.input.acconti_imposte.percentuale),
  equity: g.cap,
  loan: g.loan,
  interestRate: p(g.tasso),
  loanMonths: g.dur,
  interestOnlyMonths: g.pre,
  seasonality: fixture.input.stagionalita.map(p),
  revenueLines: fixture.input.linee.map((l) => ({
    price: l.prezzo,
    variableCost: l.costo_variabile,
    initialUnits: l.volume_primo_mese,
    growth: p(l.crescita_mensile),
    maxUnits: l.volume_massimo,
    type: l.tipo === 'Servizio' ? ('service' as const) : ('product' as const),
    hoursPerUnit: l.ore_per_unita,
    salesVat: p(l.iva_vendite),
    purchaseVat: p(l.iva_acquisti),
  })),
  fixedCosts: fixture.input.costi_fissi.map((c) => ({
    amount: c.importo_mensile,
    startMonth: c.mese_inizio,
    vat: p(c.iva),
  })),
  staff: fixture.input.personale.map((c) => ({
    timeShare: c.addetti,
    grossSalary: c.lordo_annuo,
    socialCharges: p(c.oneri),
    startMonth: c.mese_inizio,
  })),
  makeOrBuy: fixture.input.make_or_buy.map((x) => ({
    name: x.attivita,
    choice: x.scelta === 'Buy' ? ('buy' as const) : ('make' as const),
    linkedTo: LINKED_TO[x.collegata_a],
    quantityPerUnit: x.quantita_per_unita,
    startMonth: x.mese_inizio,
    makeRunningVat: p(x.iva_make_correnti),
    investmentAndBuyVat: p(x.iva_make_investimento_e_buy),
    makeInvestment: x.make.investimento,
    usefulYears: x.make.anni,
    makeFixedCost: x.make.fisso_mensile,
    makeUnitCost: x.make.per_unita,
    buySetupCost: x.buy.attivazione,
    buyFixedCost: x.buy.canone_mensile,
    buyUnitCost: x.buy.per_unita,
  })),
  investments: fixture.input.investimenti.map((c) => ({
    amount: c.importo,
    month: c.mese,
    usefulYears: c.anni,
    vat: p(c.iva),
  })),
};
const assertClose = (a: number | null | undefined, b: number, what: string) =>
  assert.ok(typeof a === 'number' && Math.abs(a - b) < 0.01, `${what}: ${a} invece di ${b}`);

const levers = (v: Record<'vp' | 'vv' | 'vg' | 'vc' | 'vf' | 'vi' | 'vm' | 'vd', number>) => ({
  price: p(v.vp),
  volume: p(v.vv),
  growth: p(v.vg),
  variableCosts: p(v.vc),
  fixedCosts: p(v.vf),
  investments: p(v.vi),
  delay: v.vm,
  collectionDays: v.vd,
});

const withVat22 = (vat: 'quarterly' | 'monthly'): EconomicInputs => ({
  ...economics,
  vatRegime: vat,
  revenueLines: economics.revenueLines.map((l) => ({ ...l, salesVat: 22, purchaseVat: 22 })),
});
type ExpectedValues = typeof fixture.attesi;
const cases: Record<string, [EconomicInputs, ExpectedValues]> = {
  example: [economics, fixture.attesi],
  'IVA 22% trimestrale': [withVat22('quarterly'), fixture.altri_casi.iva_22_trimestrale.attesi],
  'IVA 22% mensile': [withVat22('monthly'), fixture.altri_casi.iva_22_mensile.attesi],
  'senza IVA e acconti': [
    { ...economics, vatRegime: 'none', taxAdvance: 0 },
    fixture.altri_casi.senza_iva_e_acconti.attesi,
  ],
};
for (const [title, [e, expectedValues]] of Object.entries(cases))
  for (const [name, v] of Object.entries(fixture.input.scenari))
    test(`${title}, ${name}: coincide con il foglio di calcolo`, () => {
      const r = calculate(e, levers(v));
      const a = expectedValues[name as keyof ExpectedValues];
      const months = (k: keyof Month, series: number[]) => {
        assert.equal(series.length, 36);
        for (const [i, x] of series.entries()) assertClose(r.months[i]?.[k], x, `${k} mese ${i + 1}`);
      };
      months('cash', a.cassa_mensile);
      months('vatPaid', a.versamenti_iva_mensili);
      months('vatPosition', a.posizione_iva_mensile);
      months('taxesPaid', a.imposte_versate_mensili);
      months('loss', a.perdita_mensile);
      r.years.forEach((x, i) => {
        assertClose(x.revenue, a.ricavi[i] as number, 'revenue');
        assertClose(x.operatingMargin, a.ebitda[i] as number, 'ebitda');
        assertClose(x.netProfit, a.utile_netto[i] as number, 'utile');
        assertClose(x.taxes, a.imposte_competenza[i] as number, 'taxes');
        assertClose(x.breakEvenRevenue, a.ricavi_pareggio[i] as number, 'pareggio');
      });
      assertClose(r.minimumCash, a.cassa_minima, 'cassa minima');
      assert.equal(r.minimumCashMonth, a.mese_cassa_minima);
    });

test('punti di rottura e peso delle leve coincidono con il foglio', () => {
  const names: Record<string, LeverKey> = {
    prezzo: 'price',
    volumi: 'volume',
    crescita: 'growth',
    costi_variabili: 'variableCosts',
    costi_fissi_personale: 'fixedCosts',
    investimenti: 'investments',
    ritardo_mesi: 'delay',
    giorni_incasso: 'collectionDays',
  };
  for (const [e, a] of [
    [economics, fixture.rottura.con_iva],
    [{ ...economics, vatRegime: 'none', taxAdvance: 0 }, fixture.rottura.senza_iva_e_acconti],
  ] as [EconomicInputs, typeof fixture.rottura.con_iva][]) {
    const r = analyze({
      economics: e,
      scenarios: { worst: levers(fixture.input.scenari.worst), best: levers(fixture.input.scenari.best) },
    });
    for (const [n, x] of Object.entries(a.punti_rottura))
      assert.equal(r.breakingPoints.find((y) => y.lever.key === names[n])?.value, x, n);
    for (const [n, x] of Object.entries(a.effetto_10_percento))
      assertClose(-(r.weights.find((y) => y.lever.key === names[n])?.cashLost ?? Number.NaN), x, n);
    for (const [n, x] of Object.entries(a.cassa_minima_singola_variazione_worst))
      assertClose(r.shocks.find((y) => y.lever.key === names[n])?.minimumCash, x, n);
  }
});

test('un piano vuoto non produce errori né NaN', () => {
  const r = calculate({ revenueLines: [], fixedCosts: [], staff: [], investments: [] });
  assert.equal(r.finalCash, 0);
  assert.equal(r.firstProfitableYear, null);
});

test('fare o comprare: entra nei conti solo l’opzione scelta', () => {
  const base = {
    salesStartMonth: 1,
    revenueLines: [{ price: 10, variableCost: 4, initialUnits: 100, growth: 0 }],
    fixedCosts: [],
    staff: [],
    investments: [],
    equity: 10000,
  };
  const x = {
    startMonth: 1,
    makeInvestment: 1200,
    usefulYears: 1,
    makeFixedCost: 50,
    makeUnitCost: 0.5,
    buyFixedCost: 0,
    buyUnitCost: 2,
  };
  const withChoice = (s: Item<'makeOrBuy'>['choice']) =>
    calculate({ ...base, makeOrBuy: [{ ...x, choice: s }] });
  assert.equal(withChoice('undecided').finalCash, calculate(base).finalCash);
  // Interno: 1.200 + 36 × (50 + 100 × 0,5) = 4.800. Esterno: 36 × 100 × 2 = 7.200.
  assertClose(calculate(base).finalCash - withChoice('make').finalCash, 4800, 'make');
  assertClose(calculate(base).finalCash - withChoice('buy').finalCash, 7200, 'buy');
  assertClose(alternativeCost(base, x, 'make').cash, 4800, 'confronto interno');
  assertClose(alternativeCost(base, x, 'buy').cash, 7200, 'confronto esterno');
});

test('fare o comprare: le due alternative coincidono con il foglio nei tre scenari', () => {
  const names: Record<string, 'worst' | 'base' | 'best'> = {
    'Worst case': 'worst',
    'Caso base': 'base',
    'Best case': 'best',
  };
  for (const a of fixture.confronto_make_or_buy) {
    const x = economics.makeOrBuy?.find((y) => y.name === a.attivita);
    const scenario = names[a.scenario];
    assert.ok(x && scenario);
    const scenarios = levers(fixture.input.scenari[scenario]);
    const i = alternativeCost(economics, x, 'make', scenarios),
      e = alternativeCost(economics, x, 'buy', scenarios);
    assertClose(i.cash, a.make_cassa, 'interno, cassa');
    assertClose(i.economic, a.make_economico, 'interno, economico');
    assertClose(e.cash, a.buy_cassa, 'esterno, cassa');
    assertClose(e.economic, a.buy_economico, 'esterno, economico');
    if (a.volume_indifferenza) assertClose(breakEvenQuantity(x), a.volume_indifferenza, 'indifferenza');
  }
});

test('l’esempio dell’app dà gli stessi risultati del foglio', () => {
  const P = examplePlan();
  for (const s of ['worst', 'base', 'best'] as const)
    assertClose(
      calculate(P.economics, s === 'base' ? {} : P.scenarios[s]).finalCash,
      fixture.attesi[s].cassa_mensile[35] as number,
      s,
    );
});

test('perdita possibile: capitale più debito residuo meno la cassa', () => {
  const economics = {
    salesStartMonth: 1,
    revenueLines: [],
    fixedCosts: [{ amount: 100, startMonth: 1 }],
    staff: [],
    investments: [],
    equity: 1000,
    loan: 5000,
  };
  const r = calculate({ ...economics, interestRate: 0, loanMonths: 60 });
  assertClose(r.peakLoss, 3600, 'il prestito non è una perdita finché resta in cassa');
});
