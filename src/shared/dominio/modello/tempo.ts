/* Orizzonte del piano: tre anni di dodici mesi, numerati da 1. */
export const MESI_ANNO = 12;
export const ANNI = 3;
export const MESI = ANNI * MESI_ANNO;

export const TUTTI_I_MESI = Array.from({ length: MESI }, (_, i) => i + 1);
export const TUTTI_GLI_ANNI = Array.from({ length: ANNI }, (_, i) => i);

/** Anno del piano a cui appartiene un mese, da 0. */
export const annoDi = (mese: number) => Math.floor((mese - 1) / MESI_ANNO);
export const mesiDellAnno = <T>(mesi: readonly T[], anno: number) =>
  mesi.slice(anno * MESI_ANNO, (anno + 1) * MESI_ANNO);

export const somma = <T>(elenco: readonly T[], valore: (x: T) => number) =>
  elenco.reduce((totale, x) => totale + valore(x), 0);
