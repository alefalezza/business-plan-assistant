/* Tabelle dei risultati, usate nei passi e nel riepilogo. */
import { html } from 'lit-html';
import type { Results } from '../../shared/domain/analysis.ts';
import { type Lever, SCENARIOS } from '../../shared/domain/levers.ts';
import { compareAlternatives } from '../../shared/domain/makeOrBuy.ts';
import type { ScenarioResult, Year } from '../../shared/domain/model/types.ts';
import { euro, formatSigned, toNumber } from '../../shared/formatting.ts';
import type { Plan } from '../../shared/schema/plan.ts';
import type { Item } from '../../shared/schema/sections.ts';
import { amount } from './common.ts';

const table = (headers: readonly string[], rows: unknown) =>
  html`<div class="scroll">
    <table>
      <thead>
        <tr>
          ${headers.map((x) => html`<th>${x}</th>`)}
        </tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
    </table>
  </div>`;
const row = (label: string, cells: readonly unknown[], highlight = false) =>
  html`<tr class=${highlight ? 't' : ''}>
    <td>${label}</td>
    ${cells.map((x) => html`<td>${x}</td>`)}
  </tr>`;

interface StatementLine {
  label: string;
  key: Exclude<keyof Year, 'breakEvenRevenue'>;
  /** I costi si mostrano con il segno meno. */
  cost?: true;
  highlight?: true;
}
const INCOME_STATEMENT: readonly StatementLine[] = [
  { label: 'Ricavi', key: 'revenue' },
  { label: 'Costi variabili', key: 'variableCosts', cost: true },
  { label: 'Commissioni', key: 'commissions', cost: true },
  { label: 'Personale', key: 'staffCost', cost: true },
  { label: 'Spese fisse', key: 'fixedCosts', cost: true },
  { label: 'Margine operativo lordo', key: 'operatingMargin', highlight: true },
  { label: 'Ammortamenti', key: 'depreciation', cost: true },
  { label: 'Interessi', key: 'financialCharges', cost: true },
  { label: 'Imposte', key: 'taxes', cost: true },
  { label: 'Utile netto', key: 'netProfit', highlight: true },
  { label: 'Rimborso del prestito', key: 'loanRepayment', cost: true },
  { label: 'Imposte pagate, acconti compresi', key: 'taxesPaid', cost: true },
  { label: 'IVA versata', key: 'vatPaid', cost: true },
  { label: 'Cassa a fine anno', key: 'cash', highlight: true },
];

export const yearlyTable = ({ base }: Results) =>
  table(
    ['Caso base', 'Anno 1', 'Anno 2', 'Anno 3'],
    INCOME_STATEMENT.map(({ label, key, cost, highlight }) =>
      row(
        label,
        base.years.map((year) => amount(cost ? -year[key] : year[key])),
        highlight,
      ),
    ),
  );

const COMPARISON: readonly { label: string; value: (s: ScenarioResult) => unknown; highlight?: true }[] = [
  { label: 'Ricavi anno 1', value: (s) => euro(s.years[0]?.revenue) },
  { label: 'Ricavi anno 3', value: (s) => euro(s.years[2]?.revenue) },
  { label: 'Utile netto anno 3', value: (s) => amount(s.years[2]?.netProfit ?? 0) },
  { label: 'Ricavi di pareggio anno 3', value: (s) => euro(s.years[2]?.breakEvenRevenue) },
  {
    label: 'Primo anno in utile',
    value: (s) => (s.firstProfitableYear ? `anno ${s.firstProfitableYear}` : 'nessuno'),
  },
  { label: 'Cassa minima', value: (s) => amount(s.minimumCash) },
  { label: 'Capitale che manca', value: (s) => euro(s.missingCapital), highlight: true },
  { label: 'Cassa dopo 36 mesi', value: (s) => amount(s.finalCash), highlight: true },
];
export const comparisonTable = (results: Results) =>
  table(
    ['', ...SCENARIOS.map((s) => s.name)],
    COMPARISON.map(({ label, value, highlight }) =>
      row(
        label,
        SCENARIOS.map((s) => value(results[s.key])),
        highlight,
      ),
    ),
  );

const withUnit = (value: number, { unit }: Lever) =>
  formatSigned(value) + (Math.abs(value) === 1 && unit === ' mesi' ? ' mese' : unit);

/** Punti di rottura, dalla leva con meno margine rispetto al worst case. */
export const breakingPointsTable = ({ scenarios }: Plan, { base, breakingPoints, shocks }: Results) => {
  if (base.minimumCash < 0) return html`<p>La cassa finisce già nel caso base: prima sistema quello.</p>`;
  const usedShare = ({ lever, value }: (typeof breakingPoints)[number]) =>
    value === null ? -1 : toNumber(scenarios.worst[lever.key]) / value;
  return table(
    ['Se cambia solo questo', 'La cassa finisce con', 'Nel tuo worst case', 'Regge?'],
    breakingPoints
      .toSorted((a, b) => usedShare(b) - usedShare(a))
      .map(({ lever, value }) => {
        const shock = shocks.find((x) => x.lever === lever);
        const holds = shock && shock.minimumCash >= 0;
        return row(lever.name, [
          value === null ? 'non si rompe' : withUnit(value, lever),
          shock ? withUnit(shock.value, lever) : 'nessuna variazione',
          !shock ? '' : holds ? 'sì' : html`<span class="neg">no</span>`,
        ]);
      }),
  );
};

export const CHEAPER_NAMES = { make: 'interno', buy: 'esterno', even: 'pari' } as const;
/** Confronto fare o comprare di una voce nei tre scenari. */
export const makeOrBuyComparison = ({ economics, scenarios }: Plan, item: Item<'makeOrBuy'>) =>
  SCENARIOS.map(({ key, name }) => ({
    name,
    ...compareAlternatives(economics, item, key === 'base' ? {} : scenarios[key]),
  }));
