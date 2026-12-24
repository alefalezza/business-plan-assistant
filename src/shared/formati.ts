/* Formati di numeri, date e testi, comuni a browser e server. */
const intero = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 0, useGrouping: 'always' });
const decimale = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1, useGrouping: 'always' });

export const formattaIntero = (x: number) => intero.format(x);
export const formattaDecimale = (x: number) => decimale.format(x);
export const conSegno = (x: number) => (x > 0 ? '+' : '') + decimale.format(x);

export const euro = (x: number | null | undefined) =>
  x == null || !Number.isFinite(x) ? 'n.d.' : `${intero.format(Math.abs(x) < 0.5 ? 0 : x)}\u00a0€`;

/** Da AAAA-MM-GG a GG/MM/AAAA. */
export const dataItaliana = (x: string) => (x ? x.split('-').reverse().join('/') : '');

/** Valore numerico, zero se manca o non è un numero. */
export const numero = (x: unknown) => Number(x) || 0;

/** Vero se il testo è abbastanza lungo da dire qualcosa. */
export const haTesto = (testo: string, minimo = 15) => testo.trim().length >= minimo;
