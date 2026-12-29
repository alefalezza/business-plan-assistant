/* Tabelle dei risultati, usate nei passi e nel riepilogo. */
import type { ReactNode } from 'react';
import type { Results } from '../../shared/domain/analysis.ts';
import { type Lever, SCENARIOS } from '../../shared/domain/levers.ts';
import { compareAlternatives } from '../../shared/domain/makeOrBuy.ts';
import type { ScenarioResult, Year } from '../../shared/domain/model/types.ts';
import { euro, formatSigned, toNumber } from '../../shared/formatting.ts';
import type { Plan } from '../../shared/schema/plan.ts';
import type { Item } from '../../shared/schema/sections.ts';
import { Amount } from './common.tsx';

const Table = ({ headers, children }: { headers: readonly string[]; children: ReactNode }) => (
  <div className="scroll">
    <table>
      <thead>
        <tr>
          {headers.map((x) => (
            <th key={x}>{x}</th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  </div>
);
/** Riga con una cella per colonna: le colonne sono fisse, quindi la posizione le identifica. */
const Row = ({
  label,
  cells,
  highlight = false,
}: {
  label: string;
  cells: readonly ReactNode[];
  highlight?: boolean | undefined;
}) => (
  <tr className={highlight ? 't' : ''}>
    <td>{label}</td>
    {cells.map((x, column) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: le colonne non cambiano ordine
      <td key={column}>{x}</td>
    ))}
  </tr>
);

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

export const YearlyTable = ({ results: { base } }: { results: Results }) => (
  <Table headers={['Caso base', 'Anno 1', 'Anno 2', 'Anno 3']}>
    {INCOME_STATEMENT.map(({ label, key, cost, highlight }) => (
      <Row
        key={key}
        label={label}
        highlight={highlight}
        cells={base.years.map((year) => <Amount key={key} value={cost ? -year[key] : year[key]} />)}
      />
    ))}
  </Table>
);

const COMPARISON: readonly { label: string; value: (s: ScenarioResult) => ReactNode; highlight?: true }[] = [
  { label: 'Ricavi anno 1', value: (s) => euro(s.years[0]?.revenue) },
  { label: 'Ricavi anno 3', value: (s) => euro(s.years[2]?.revenue) },
  { label: 'Utile netto anno 3', value: (s) => <Amount value={s.years[2]?.netProfit ?? 0} /> },
  { label: 'Ricavi di pareggio anno 3', value: (s) => euro(s.years[2]?.breakEvenRevenue) },
  {
    label: 'Primo anno in utile',
    value: (s) => (s.firstProfitableYear ? `anno ${s.firstProfitableYear}` : 'nessuno'),
  },
  { label: 'Cassa minima', value: (s) => <Amount value={s.minimumCash} /> },
  { label: 'Capitale che manca', value: (s) => euro(s.missingCapital), highlight: true },
  { label: 'Cassa dopo 36 mesi', value: (s) => <Amount value={s.finalCash} />, highlight: true },
];
export const ComparisonTable = ({ results }: { results: Results }) => (
  <Table headers={['', ...SCENARIOS.map((s) => s.name)]}>
    {COMPARISON.map(({ label, value, highlight }) => (
      <Row
        key={label}
        label={label}
        highlight={highlight}
        cells={SCENARIOS.map((s) => value(results[s.key]))}
      />
    ))}
  </Table>
);

const withUnit = (value: number, { unit }: Lever) =>
  formatSigned(value) + (Math.abs(value) === 1 && unit === ' mesi' ? ' mese' : unit);

export const BREAKING_POINTS_HELP =
  'Per ogni voce, il primo peggioramento che da solo porta la cassa sotto zero. La barra confronta il tuo worst case con quel punto: se supera la linea, la cassa finisce. Chiediti quanto è plausibile ciascuno.';
/** Oltre questa quota la barra non si allunga più. */
const MAX_SHARE = 1.5;

/** Quanto del margine consuma il worst case; la linea segna il punto in cui la cassa finisce. */
const MarginBar = ({ share, holds }: { share: number; holds: boolean }) => (
  <div className="bar margin-bar" aria-hidden="true">
    <u
      style={{
        width: `${(Math.max(0, Math.min(share, MAX_SHARE)) / MAX_SHARE) * 100}%`,
        background: holds ? 'var(--b)' : 'var(--warn)',
      }}
    />
    <s style={{ left: `${100 / MAX_SHARE}%` }} />
  </div>
);

/** Punti di rottura, dalla leva con meno margine rispetto al worst case. */
export const BreakingPointsTable = ({
  plan: { scenarios },
  results: { base, breakingPoints, shocks },
}: {
  plan: Plan;
  results: Results;
}) => {
  if (base.minimumCash < 0) return <p>La cassa finisce già nel caso base: prima sistema quello.</p>;
  const usedShare = ({ lever, value }: (typeof breakingPoints)[number]) =>
    value === null ? -1 : toNumber(scenarios.worst[lever.key]) / value;
  return (
    <Table
      headers={[
        'Se cambia solo questo',
        'Margine usato',
        'La cassa finisce con',
        'Nel tuo worst case',
        'Regge?',
      ]}
    >
      {breakingPoints
        .toSorted((a, b) => usedShare(b) - usedShare(a))
        .map(({ lever, value }) => {
          const shock = shocks.find((x) => x.lever === lever);
          const holds = shock && shock.minimumCash >= 0;
          return (
            <Row
              key={lever.key}
              label={lever.name}
              cells={[
                <MarginBar key="bar" share={usedShare({ lever, value })} holds={!shock || !!holds} />,
                value === null ? 'non si rompe' : withUnit(value, lever),
                shock ? withUnit(shock.value, lever) : 'nessuna variazione',
                shock && (holds ? 'sì' : <span className="neg">no</span>),
              ]}
            />
          );
        })}
    </Table>
  );
};

export const CHEAPER_NAMES = { make: 'interno', buy: 'esterno', even: 'pari' } as const;
/** Confronto fare o comprare di una voce nei tre scenari. */
export const makeOrBuyComparison = ({ economics, scenarios }: Plan, item: Item<'makeOrBuy'>) =>
  SCENARIOS.map(({ key, name }) => ({
    name,
    ...compareAlternatives(economics, item, key === 'base' ? {} : scenarios[key]),
  }));
