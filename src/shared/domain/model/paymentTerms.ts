/* Effetto sulla cassa dei giorni di attesa per incassare e per pagare. */

const DAYS_PER_MONTH = 30;
const OPEN_MONTHS = 3; // attese fino a 90 giorni

/** Importo ancora aperto alla fine di ogni mese, se si salda dopo `days`. */
const openBalances = (amounts: readonly number[], days: number) =>
  amounts.map((_, month) => {
    let open = 0;
    for (let back = 0; back < OPEN_MONTHS; back++) {
      const share = Math.max(0, Math.min(1, days / DAYS_PER_MONTH - back));
      open += (amounts[month - back] ?? 0) * share;
    }
    return open;
  });

/** Quanto cresce, mese per mese, l'importo ancora aperto. */
export const openAmountChanges = (amounts: readonly number[], days: number) =>
  openBalances(amounts, days).map((balance, month, balances) => balance - (balances[month - 1] ?? 0));
