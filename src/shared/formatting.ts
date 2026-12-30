/* Formati di numeri, date e testi, comuni a calcoli e interfaccia. */
const integer = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 0, useGrouping: 'always' });
const decimal = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1, useGrouping: 'always' });

export const formatInteger = (x: number) => integer.format(x);
export const formatDecimal = (x: number) => decimal.format(x);
export const formatSigned = (x: number) => (x > 0 ? '+' : '') + decimal.format(x);

export const euro = (x: number | null | undefined) =>
  x == null || !Number.isFinite(x) ? 'n.d.' : `${integer.format(Math.abs(x) < 0.5 ? 0 : x)}\u00a0€`;

const cents = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2, useGrouping: 'always' });
/** Importo con i centesimi, per prezzi e costi di una singola unità. */
export const euroCents = (x: number) => `${cents.format(x)}\u00a0€`;

/** Da AAAA-MM-GG a GG/MM/AAAA. */
export const formatDate = (x: string) => (x ? x.split('-').reverse().join('/') : '');

const day = new Intl.DateTimeFormat('it-IT', { dateStyle: 'medium' });
/** Giorno di un istante in millisecondi, per esempio 5 gen 2027. */
export const formatDay = (x: number) => day.format(x);

const moment = new Intl.DateTimeFormat('it-IT', { dateStyle: 'medium', timeStyle: 'short' });
/** Giorno e ora di un istante in millisecondi. */
export const formatMoment = (x: number) => moment.format(x);

/** Valore numerico, zero se manca o non è un numero. */
export const toNumber = (x: unknown) => Number(x) || 0;

/** Vero se il testo è abbastanza lungo da dire qualcosa. */
export const hasText = (text: string, minimum = 15) => text.trim().length >= minimum;
