/* Imposte sul reddito: competenza per anno, saldo l'anno dopo e due acconti in corso d'anno. */
import { toNumber } from '../../formatting.ts';
import { ALL_MONTHS, ALL_YEARS, MONTHS_PER_YEAR, monthsOfYear, sum, yearOf } from './time.ts';
import type { EconomicInputs } from './types.ts';

const FIRST_INSTALMENT_SHARE = 0.5;
const SECOND_INSTALMENT_MONTH = 11;
const DEFAULT_BALANCE_MONTH = 6;

interface MonthlyResult {
  profitBeforeTax: number;
  operatingMargin: number;
  depreciation: number;
}

/** Imposta di ogni anno. Le perdite riducono gli utili successivi. */
export const taxesByYear = (economics: EconomicInputs, months: readonly MonthlyResult[]) => {
  let losses = 0;
  return ALL_YEARS.map((year) => {
    const ofYear = monthsOfYear(months, year);
    const profit = sum(ofYear, (x) => x.profitBeforeTax);
    const operatingProfit = sum(ofYear, (x) => x.operatingMargin - x.depreciation);
    const taxable = Math.max(0, profit - losses);
    losses = Math.max(0, losses - profit);
    return economics.taxRegime === 'flat'
      ? (taxable * toNumber(economics.flatTaxRate)) / 100
      : (taxable * toNumber(economics.ires) + Math.max(0, operatingProfit) * toNumber(economics.irap)) / 100;
  });
};

/** Imposte pagate in ogni mese. Gli acconti partono dal secondo anno. */
export const taxSchedule = (economics: EconomicInputs, taxes: readonly number[]) => {
  const tax = (year: number) => taxes[year] ?? 0;
  const advance = (year: number) =>
    year > 0 ? (toNumber(economics.taxAdvance) / 100) * Math.min(tax(year - 1), tax(year)) : 0;
  const balanceMonth = toNumber(economics.taxBalanceMonth) || DEFAULT_BALANCE_MONTH;
  return ALL_MONTHS.map((month) => {
    const year = yearOf(month);
    const monthOfYear = month - year * MONTHS_PER_YEAR;
    if (year === 0) return 0;
    let paid = 0;
    if (monthOfYear === balanceMonth)
      paid += tax(year - 1) - advance(year - 1) + advance(year) * FIRST_INSTALMENT_SHARE;
    if (monthOfYear === SECOND_INSTALMENT_MONTH) paid += advance(year) * (1 - FIRST_INSTALMENT_SHARE);
    return paid;
  });
};
