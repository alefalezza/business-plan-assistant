/* Analisi del piano: tre scenari, imprevisti presi uno alla volta, punti di rottura e peso delle leve. */
import { numero } from '../formati.ts';
import type { Piano } from '../schema/piano.ts';
import { type ChiaveLeva, LEVE, type Leva } from './leve.ts';
import { calcola } from './modello/calcola.ts';
import type { DatiEconomici, EsitoScenario } from './modello/tipi.ts';

const PASSO_PERCENTUALE = 10;
const VARIAZIONE_DI_PROVA = 10;

/** Una sola variazione del worst case, applicata al caso base. */
export interface Imprevisto {
  leva: Leva;
  valore: number;
  cassaMinima: number;
  meseSottoZero: number | null;
}
export interface PuntoDiRottura {
  leva: Leva;
  /** Null se la leva, da sola, non porta mai la cassa sotto zero. */
  valore: number | null;
}
export interface PesoLeva {
  leva: Leva;
  /** Cassa minima persa se la leva peggiora del 10%. */
  cassaPersa: number;
}
export interface Risultati extends Record<'worst' | 'base' | 'best', EsitoScenario> {
  /** Ci sono almeno un prezzo e un volume: i numeri hanno senso. */
  calcolabili: boolean;
  imprevisti: Imprevisto[];
  readonly rotture: PuntoDiRottura[];
  /** Dalla leva più pesante. */
  readonly pesi: PesoLeva[];
}

const conUnaLeva = (eco: DatiEconomici, chiave: ChiaveLeva, valore: number) =>
  calcola(eco, { [chiave]: valore });

/** Primo peggioramento intero di una sola leva che porta la cassa sotto zero, oppure null. */
export const puntoDiRottura = (eco: DatiEconomici, { chiave, verso, limite, unita }: Leva) => {
  const siRompe = (peggioramento: number) => conUnaLeva(eco, chiave, verso * peggioramento).cassaMinima < 0;
  const passo = unita === '%' ? PASSO_PERCENTUALE : 1;
  for (let x = passo; x <= limite; x += passo) {
    if (!siRompe(x)) continue;
    let esatto = x - passo + 1;
    while (esatto < x && !siRompe(esatto)) esatto++;
    return verso * esatto;
  }
  return null;
};

export const analizza = ({
  eco,
  sc,
}: {
  eco: DatiEconomici;
  sc: Pick<Piano['sc'], 'worst' | 'best'>;
}): Risultati => {
  const base = calcola(eco);
  let rotture: PuntoDiRottura[] | undefined;
  let pesi: PesoLeva[] | undefined;
  return {
    base,
    worst: calcola(eco, sc.worst),
    best: calcola(eco, sc.best),
    calcolabili: eco.linee.some((l) => numero(l.p) > 0 && numero(l.v) > 0),
    imprevisti: LEVE.filter((leva) => numero(sc.worst[leva.chiave])).map((leva) => {
      const valore = numero(sc.worst[leva.chiave]);
      const { cassaMinima, meseSottoZero } = conUnaLeva(eco, leva.chiave, valore);
      return { leva, valore, cassaMinima, meseSottoZero };
    }),
    // Calcoli più lunghi: solo quando servono.
    get rotture() {
      rotture ??= LEVE.map((leva) => ({ leva, valore: puntoDiRottura(eco, leva) }));
      return rotture;
    },
    get pesi() {
      pesi ??= LEVE.filter((leva) => leva.unita === '%')
        .map((leva) => ({
          leva,
          cassaPersa:
            base.cassaMinima - conUnaLeva(eco, leva.chiave, leva.verso * VARIAZIONE_DI_PROVA).cassaMinima,
        }))
        .sort((a, b) => b.cassaPersa - a.cassaPersa);
      return pesi;
    },
  };
};
