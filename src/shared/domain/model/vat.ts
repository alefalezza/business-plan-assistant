/* Liquidazione dell'IVA, mensile o trimestrale, con l'acconto di dicembre. */
import type { CalculationContext } from './context.ts';
import { MONTHS, MONTHS_PER_YEAR } from './time.ts';

/** Interessi di chi versa ogni trimestre. */
const QUARTERLY_INTEREST = 0.01;
/** Metodo storico o previsionale, il più basso dei due. */
const DECEMBER_ADVANCE = 0.88;
const MONTHLY_DELAY = 1;
/** Mesi tra la fine del trimestre solare e il versamento: maggio, agosto, novembre, marzo. */
const quarterlyDelay = (calendarMonth: number) => (calendarMonth === 12 ? 3 : 2);

/** `monthlyVat`: IVA sulle vendite meno IVA sugli acquisti, un valore al mese. */
export const vatSettlement = (
  { economics, vatApplies, calendarMonth }: CalculationContext,
  monthlyVat: readonly number[],
) => {
  const quarterly = economics.vatRegime === 'quarterly';
  const payments: number[] = Array(MONTHS + 5).fill(0); // alcuni versamenti cadono dopo i 36 mesi
  const pay = (index: number, amount: number) => {
    payments[index] = (payments[index] ?? 0) + amount;
  };
  let periodBalance = 0; // negativo se c'è un credito da riportare
  let decemberDue = 0; // dell'anno precedente, base dell'acconto
  let position = 0;

  return monthlyVat.map((vat, index) => {
    const month = index + 1;
    const calendar = calendarMonth(month);
    let interest = 0;
    periodBalance += vat;
    if (vatApplies && (!quarterly || calendar % 3 === 0)) {
      const due = Math.max(0, periodBalance);
      periodBalance = Math.min(0, periodBalance);
      let advance = 0;
      if (calendar === MONTHS_PER_YEAR) {
        if (month > MONTHS_PER_YEAR) advance = DECEMBER_ADVANCE * Math.min(due, decemberDue);
        decemberDue = due;
      }
      if (quarterly) interest = (due - advance) * QUARTERLY_INTEREST;
      pay(index, advance);
      pay(index + (quarterly ? quarterlyDelay(calendar) : MONTHLY_DELAY), due + interest - advance);
    }
    const paid = payments[index] ?? 0;
    position += vat + interest - paid;
    return { paid, interest, position };
  });
};
