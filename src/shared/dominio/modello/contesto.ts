/* Dati del piano e variazioni dello scenario, già convertiti e pronti per i calcoli mensili. */
import { numero } from '../../formati.ts';
import type { Variazioni } from '../leve.ts';
import { MESI_ANNO, somma } from './tempo.ts';
import type { DatiEconomici, VoceMakeOrBuy } from './tipi.ts';

const VITA_PREDEFINITA = 5;

/** Moltiplicatore di una percentuale: 10 diventa 1,1. */
export const fattore = (percentuale: unknown) => 1 + numero(percentuale) / 100;
/** Mese da cui vale una voce: il primo, se non è indicato. */
export const inizio = (voce: { da?: number | null }) => numero(voce.da) || 1;

/** L'opzione scelta di una voce fare o comprare. */
export interface Alternativa {
  da: number;
  anni: number;
  collegataA: string;
  quantita: number;
  investimento: number;
  attivazione: number;
  fisso: number;
  perUnita: number;
  ivaCorrente: number;
  ivaAvvio: number;
}

export interface Bene {
  importo: number;
  mese: number;
  vita: number;
  aliquota: number;
}

const alternativa = (voce: VoceMakeOrBuy, aliquota: (percentuale: unknown) => number): Alternativa | null => {
  if (voce.s !== 'Interno' && voce.s !== 'Esterno') return null;
  const interno = voce.s === 'Interno';
  return {
    da: inizio(voce),
    anni: numero(voce.an),
    collegataA: voce.col ?? '',
    quantita: voce.qt == null ? 1 : numero(voce.qt),
    investimento: interno ? numero(voce.mi) : 0,
    attivazione: interno ? 0 : numero(voce.ba),
    fisso: numero(interno ? voce.mf : voce.bf),
    perUnita: numero(interno ? voce.mu : voce.bu),
    ivaCorrente: aliquota(interno ? voce.im : voce.ib),
    ivaAvvio: aliquota(voce.ib),
  };
};

export const creaContesto = (eco: DatiEconomici, variazioni: Variazioni) => {
  const conIva = eco.iva === 'mese' || eco.iva === 'trim';
  const aliquota = (percentuale: unknown) => (conIva ? numero(percentuale) / 100 : 0);
  const variazioneInvestimenti = fattore(variazioni.i);

  const pesi = Array.from({ length: MESI_ANNO }, (_, i) => {
    const peso = eco.stag?.[i];
    return peso == null ? 100 : numero(peso);
  });
  const pesoMedio = somma(pesi, (x) => x) / MESI_ANNO || 1;
  const primoMeseSolare = (Number(String(eco.data ?? '').slice(5, 7)) || 1) - 1;
  const indiceSolare = (mese: number) => (primoMeseSolare + mese - 1) % MESI_ANNO;

  // Fare o comprare: entra nei conti solo l'opzione scelta.
  const alternative = (eco.mob ?? []).map((x) => alternativa(x, aliquota)).filter((x) => x !== null);
  const bene = (importo: unknown, mese: unknown, anni: unknown, iva: number): Bene => ({
    importo: numero(importo) * variazioneInvestimenti,
    mese: Math.max(1, numero(mese) || 1),
    vita: Math.max(1, (numero(anni) || VITA_PREDEFINITA) * MESI_ANNO),
    aliquota: iva,
  });

  return {
    eco,
    variazioni,
    conIva,
    aliquota,
    alternative,
    variazioneInvestimenti,
    beni: [
      ...eco.inv.map((x) => bene(x.e, x.da, x.an, aliquota(x.iva))),
      ...alternative.map((x) => bene(x.investimento, x.da, x.anni, x.ivaAvvio)),
    ],
    /** Primo mese di vendita, con il ritardo dello scenario. */
    apertura: Math.max(1, Math.round(numero(eco.open) || 1)) + Math.round(numero(variazioni.d)),
    stagionalita: (mese: number) => (pesi[indiceSolare(mese)] ?? 0) / pesoMedio,
    /** Mese dell'anno solare, da 1 a 12. */
    meseSolare: (mese: number) => indiceSolare(mese) + 1,
  };
};
export type ContestoCalcolo = ReturnType<typeof creaContesto>;
