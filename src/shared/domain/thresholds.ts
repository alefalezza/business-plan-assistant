/* Soglie pratiche usate da regole e verifiche. Non sono leggi: sono minimi prudenti. */
export const MIN_INTERVIEWS = 10;
export const MIN_PAYING_CUSTOMERS = 1;
export const MIN_READERS = 3;
export const MIN_COMPETITORS = 2;
export const MIN_ASSETS = 3;
export const MIN_OPPORTUNITIES = 2;
export const MIN_RISKS = 3;
export const MIN_HYPOTHESES = 3;
/** Impatto per probabilità da cui una voce pesa molto. */
export const HIGH_PRIORITY = 12;
export const MEDIUM_PRIORITY = 6;
/** Quota dei clienti potenziali richiesta dal piano (%). */
export const WARNING_MARKET_SHARE = 10;
export const CRITICAL_MARKET_SHARE = 30;
/** Credito IVA che merita una segnalazione (€). */
export const SIGNIFICANT_VAT_CREDIT = 5000;
/** Mesi di spese fisse e personale che la cassa minima dovrebbe coprire. */
export const RESERVE_MONTHS = 2;
/** Parte del margine usata dal worst case oltre la quale basta poco per finire la cassa. */
export const TIGHT_MARGIN = 2 / 3;
/** Mesi di vita che i risparmi di casa dovrebbero coprire a chi parte con poco. */
export const MIN_PERSONAL_RESERVE_MONTHS = 6;
/** Quanto il prezzo può superare quello dei concorrenti. */
export const COMPETITOR_PRICE_MARGIN = 1.2;
