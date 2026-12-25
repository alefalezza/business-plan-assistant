/*
 * Modello economico a 36 mesi. Funzione pura, usata dal browser e dai test.
 * Segue il foglio "modello-economico-business-plan.xlsx" (scheda "Regole di calcolo").
 * Importi in euro senza IVA: con il regime "no" i costi si intendono IVA inclusa. Percentuali scritte come numeri (10 = 10%).
 */
import { toNumber } from '../../formatting.ts';
import type { Adjustments } from '../levers.ts';
import { createContext } from './context.ts';
import { loanSchedule } from './loan.ts';
import { monthlyOperations } from './operations.ts';
import { openAmountChanges } from './paymentTerms.ts';
import { taxesByYear, taxSchedule } from './taxes.ts';
import { ALL_MONTHS, ALL_YEARS, MONTHS_PER_YEAR, monthsOfYear, sum } from './time.ts';
import type { EconomicInputs, IncomeStatement, Month, ScenarioResult, Year } from './types.ts';
import { vatSettlement } from './vat.ts';

const YEARLY_LINES = [
  'units',
  'revenue',
  'variableCosts',
  'commissions',
  'staffCost',
  'fixedCosts',
  'operatingMargin',
  'depreciation',
  'loanInterest',
  'financialCharges',
  'profitBeforeTax',
  'taxes',
  'netProfit',
  'loanRepayment',
  'vatPaid',
  'taxesPaid',
] as const satisfies readonly (keyof IncomeStatement)[];

/** Valore di una serie mensile, che ha sempre un elemento per ogni mese del piano. */
const al = <T>(series: readonly T[], index: number) => series[index] as T;

const calculateMonths = (economics: EconomicInputs, adjustments: Adjustments): Month[] => {
  const context = createContext(economics, adjustments);
  const operations = ALL_MONTHS.map((month) => monthlyOperations(context, month));
  const loan = loanSchedule(economics);
  const vat = vatSettlement(
    context,
    operations.map((g) => g.sales.vat - g.variable.vat - g.fixed.vat - g.investments.vat),
  );
  const newReceivables = openAmountChanges(
    operations.map((g) => g.sales.amount + g.sales.vat),
    toNumber(economics.collectionDays) + toNumber(adjustments.collectionDays),
  );
  const newPayables = openAmountChanges(
    operations.map((g) => g.variable.amount + g.variable.vat),
    toNumber(economics.paymentDays),
  );
  const results = operations.map((g, i) => {
    const financialCharges = al(loan, i).interest + al(vat, i).interest;
    return {
      operatingMargin: g.operatingMargin,
      depreciation: g.depreciation,
      financialCharges,
      profitBeforeTax: g.operatingMargin - g.depreciation - financialCharges,
    };
  });
  const yearlyTaxes = taxesByYear(economics, results);
  const taxesPaid = taxSchedule(economics, yearlyTaxes);

  const equity = toNumber(economics.equity);
  let cash = equity + toNumber(economics.loan);
  return operations.map((g, i) => {
    const { interest, repayment, outstandingDebt } = al(loan, i);
    const { paid, position } = al(vat, i);
    const taxes = g.month % MONTHS_PER_YEAR === 0 ? al(yearlyTaxes, g.month / MONTHS_PER_YEAR - 1) : 0;
    const vatFlow = g.sales.vat - g.variable.vat - g.fixed.vat - g.investments.vat - paid;
    cash +=
      g.operatingMargin +
      vatFlow -
      al(newReceivables, i) +
      al(newPayables, i) -
      al(taxesPaid, i) -
      g.investments.amount -
      interest -
      repayment;
    return {
      ...al(results, i),
      month: g.month,
      units: g.units,
      revenue: g.sales.amount,
      variableCosts: g.variable.amount,
      commissions: g.commissions,
      staffCost: g.staffCost,
      fixedCosts: g.fixed.amount,
      loanInterest: interest,
      taxes,
      netProfit: al(results, i).profitBeforeTax - taxes,
      loanRepayment: repayment,
      vatPaid: paid,
      taxesPaid: al(taxesPaid, i),
      investments: g.investments.amount,
      vatPosition: position,
      hoursNeeded: g.hoursNeeded,
      hoursAvailable: g.hoursAvailable,
      outstandingDebt,
      cash,
      loss: equity + outstandingDebt + Math.max(0, position) - cash,
    };
  });
};

const summarizeYear = (months: readonly Month[]): Year => {
  const totals = Object.fromEntries(
    YEARLY_LINES.map((item) => [item, sum(months, (m) => m[item])]),
  ) as unknown as IncomeStatement;
  const { revenue, variableCosts, commissions, staffCost, fixedCosts, depreciation, financialCharges } =
    totals;
  const margin = revenue ? (revenue - variableCosts - commissions) / revenue : 0;
  return {
    ...totals,
    breakEvenRevenue: margin > 0 ? (staffCost + fixedCosts + depreciation + financialCharges) / margin : null,
    cash: months.at(-1)?.cash ?? 0,
  };
};

const firstProfitableYear = (years: readonly Year[]) => {
  const lastLossYear = years.findLastIndex((a) => !(a.netProfit > 0));
  return lastLossYear === years.length - 1 ? null : lastLossYear + 2;
};

export const calculate = (economics: EconomicInputs, adjustments: Adjustments = {}): ScenarioResult => {
  const months = calculateMonths(economics, adjustments);
  const years = ALL_YEARS.map((year) => summarizeYear(monthsOfYear(months, year)));
  const worst = months.reduce((a, b) => (b.cash < a.cash ? b : a));
  return {
    months,
    years,
    initialCash: toNumber(economics.equity) + toNumber(economics.loan),
    minimumCash: worst.cash,
    minimumCashMonth: worst.month,
    firstNegativeMonth: months.find((m) => m.cash < 0)?.month ?? null,
    missingCapital: Math.max(0, -worst.cash),
    firstProfitableYear: firstProfitableYear(years),
    maxVatCredit: Math.max(0, ...months.map((m) => -m.vatPosition)),
    finalCash: al(months, months.length - 1).cash,
    peakLoss: Math.max(0, ...months.map((m) => m.loss)),
    peakUnits: Math.max(...months.map((m) => m.units)),
  };
};
