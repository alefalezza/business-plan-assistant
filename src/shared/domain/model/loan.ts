/* Prestito a rata costante, con mesi iniziali di soli interessi. La prima rata è nel mese 2. */
import { toNumber } from '../../formatting.ts';
import { ALL_MONTHS } from './time.ts';
import type { EconomicInputs } from './types.ts';

const DEFAULT_TERM = 60;
const NEGLIGIBLE_BALANCE = 0.005;

export const loanSchedule = (economics: EconomicInputs) => {
  const amount = toNumber(economics.loan);
  const rate = toNumber(economics.interestRate) / 1200;
  const interestOnlyMonths = Math.max(0, Math.round(toNumber(economics.interestOnlyMonths)));
  const instalments = Math.max(
    1,
    Math.round(toNumber(economics.loanMonths) || DEFAULT_TERM) - interestOnlyMonths,
  );
  const instalment = rate ? (amount * rate) / (1 - (1 + rate) ** -instalments) : amount / instalments;

  let debt = amount;
  return ALL_MONTHS.map((month) => {
    const interest = month > 1 ? debt * rate : 0;
    const isRepaying = month > interestOnlyMonths + 1 && debt > NEGLIGIBLE_BALANCE;
    const repayment = isRepaying ? Math.min(debt, instalment - interest) : 0;
    debt -= repayment;
    return { interest, repayment, outstandingDebt: debt };
  });
};
