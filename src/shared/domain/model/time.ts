/* Orizzonte del piano: tre anni di dodici mesi, numerati da 1. */
export const MONTHS_PER_YEAR = 12;
export const YEARS = 3;
export const MONTHS = YEARS * MONTHS_PER_YEAR;

export const ALL_MONTHS = Array.from({ length: MONTHS }, (_, i) => i + 1);
export const ALL_YEARS = Array.from({ length: YEARS }, (_, i) => i);

/** Anno del piano a cui appartiene un mese, da 0. */
export const yearOf = (month: number) => Math.floor((month - 1) / MONTHS_PER_YEAR);
export const monthsOfYear = <T>(months: readonly T[], year: number) =>
  months.slice(year * MONTHS_PER_YEAR, (year + 1) * MONTHS_PER_YEAR);

export const sum = <T>(list: readonly T[], value: (x: T) => number) =>
  list.reduce((total, x) => total + value(x), 0);
