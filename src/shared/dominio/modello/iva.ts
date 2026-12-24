/* Liquidazione dell'IVA, mensile o trimestrale, con l'acconto di dicembre. */
import type { ContestoCalcolo } from './contesto.ts';
import { MESI, MESI_ANNO } from './tempo.ts';

/** Interessi di chi versa ogni trimestre. */
const INTERESSI_TRIMESTRALI = 0.01;
/** Metodo storico o previsionale, il più basso dei due. */
const ACCONTO_DICEMBRE = 0.88;
const ATTESA_MENSILE = 1;
/** Mesi tra la fine del trimestre solare e il versamento: maggio, agosto, novembre, marzo. */
const attesaTrimestrale = (meseSolare: number) => (meseSolare === 12 ? 3 : 2);

/** `ivaDelMese`: IVA sulle vendite meno IVA sugli acquisti, un valore al mese. */
export const liquidazioneIva = (
  { eco, conIva, meseSolare }: ContestoCalcolo,
  ivaDelMese: readonly number[],
) => {
  const trimestrale = eco.iva === 'trim';
  const versamenti: number[] = Array(MESI + 5).fill(0); // alcuni versamenti cadono dopo i 36 mesi
  const versa = (indice: number, importo: number) => {
    versamenti[indice] = (versamenti[indice] ?? 0) + importo;
  };
  let saldoPeriodo = 0; // negativo se c'è un credito da riportare
  let dovutaDicembre = 0; // dell'anno precedente, base dell'acconto
  let posizione = 0;

  return ivaDelMese.map((iva, indice) => {
    const mese = indice + 1;
    const solare = meseSolare(mese);
    let interessi = 0;
    saldoPeriodo += iva;
    if (conIva && (!trimestrale || solare % 3 === 0)) {
      const dovuta = Math.max(0, saldoPeriodo);
      saldoPeriodo = Math.min(0, saldoPeriodo);
      let acconto = 0;
      if (solare === MESI_ANNO) {
        if (mese > MESI_ANNO) acconto = ACCONTO_DICEMBRE * Math.min(dovuta, dovutaDicembre);
        dovutaDicembre = dovuta;
      }
      if (trimestrale) interessi = (dovuta - acconto) * INTERESSI_TRIMESTRALI;
      versa(indice, acconto);
      versa(
        indice + (trimestrale ? attesaTrimestrale(solare) : ATTESA_MENSILE),
        dovuta + interessi - acconto,
      );
    }
    const versata = versamenti[indice] ?? 0;
    posizione += iva + interessi - versata;
    return { versata, interessi, posizione };
  });
};
