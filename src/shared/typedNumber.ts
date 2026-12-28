/*
 * Numeri scritti a mano, letti allo stesso modo con qualunque lingua del browser.
 * La virgola separa i decimali. Il punto seguito da gruppi di tre cifre separa le migliaia
 * («1.500» è 1500), altrimenti separa i decimali («1.5» è 1,5).
 */

const GROUPED = /^-?[1-9]\d{0,2}(\.\d{3})+$/;
const WITH_COMMA = /^-?(\d+|[1-9]\d{0,2}(\.\d{3})+)?,\d*$/;
const PLAIN = /^-?\d*\.?\d*$/;

/** null se il testo è vuoto, undefined se non è un numero. */
export const readNumber = (typed: string): number | null | undefined => {
  const text = typed.replace(/\s/g, '');
  if (!text) return null;
  let digits: string;
  if (WITH_COMMA.test(text)) digits = text.replaceAll('.', '').replace(',', '.');
  else if (GROUPED.test(text)) digits = text.replaceAll('.', '');
  else if (PLAIN.test(text)) digits = text;
  else return undefined;
  const value = /\d/.test(digits) ? Number(digits) : Number.NaN;
  return Number.isFinite(value) ? value : undefined;
};

/** Con la virgola e senza punti delle migliaia: riletto, dà lo stesso numero. */
export const writeNumber = (value: number) => String(value).replace('.', ',');
