/* Fare o comprare: confronto dei costi tra le due alternative di una voce. */
import { numero } from '../formati.ts';
import type { Variazioni } from './leve.ts';
import { calcola } from './modello/calcola.ts';
import { somma } from './modello/tempo.ts';
import type { DatiEconomici, VoceMakeOrBuy } from './modello/tipi.ts';

export interface CostoAlternativa {
  /** Uscite di cassa. */
  cassa: number;
  /** Costo di gestione più ammortamento. */
  economico: number;
}

/** Costo in 36 mesi di un'alternativa, senza imposte e interessi. */
export const costoAlternativa = (
  eco: DatiEconomici,
  voce: VoceMakeOrBuy,
  scelta: 'Interno' | 'Esterno',
  variazioni?: Variazioni,
): CostoAlternativa => {
  const { mesi: con } = calcola({ ...eco, mob: [{ ...voce, s: scelta }] }, variazioni);
  const { mesi: senza } = calcola({ ...eco, mob: [] }, variazioni);
  const differenza = (costo: (mese: (typeof con)[number]) => number) =>
    somma(con, costo) - somma(senza, costo);
  return {
    cassa: differenza((m) => m.investimenti + m.speseFisse + m.costiVariabili),
    economico: differenza((m) => m.ammortamenti + m.speseFisse + m.costiVariabili),
  };
};

/** Costo economico delle due alternative e quale conviene. */
export const confrontaAlternative = (eco: DatiEconomici, voce: VoceMakeOrBuy, variazioni?: Variazioni) => {
  const interno = costoAlternativa(eco, voce, 'Interno', variazioni).economico;
  const esterno = costoAlternativa(eco, voce, 'Esterno', variazioni).economico;
  const conviene = Math.abs(interno - esterno) < 1 ? 'pari' : interno < esterno ? 'interno' : 'esterno';
  return { interno, esterno, conviene };
};

/** Quantità mensile oltre la quale conviene l'interno, oppure null se non c'è un punto di pari costo. */
export const quantitaDiPariCosto = (voce: VoceMakeOrBuy) => {
  const quotaInvestimento = numero(voce.mi) / ((numero(voce.an) || 5) * 12);
  const fissoInPiu = numero(voce.mf) + quotaInvestimento - numero(voce.bf);
  const quantita = fissoInPiu / (numero(voce.bu) - numero(voce.mu));
  return Number.isFinite(quantita) && quantita > 0 ? quantita : null;
};
