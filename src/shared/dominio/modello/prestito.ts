/* Prestito a rata costante, con mesi iniziali di soli interessi. La prima rata è nel mese 2. */
import { numero } from '../../formati.ts';
import { TUTTI_I_MESI } from './tempo.ts';
import type { DatiEconomici } from './tipi.ts';

const DURATA_PREDEFINITA = 60;
const SALDO_TRASCURABILE = 0.005;

export const pianoDelPrestito = (eco: DatiEconomici) => {
  const importo = numero(eco.fin);
  const tasso = numero(eco.tasso) / 1200;
  const preammortamento = Math.max(0, Math.round(numero(eco.pre)));
  const rate = Math.max(1, Math.round(numero(eco.mesi) || DURATA_PREDEFINITA) - preammortamento);
  const rata = tasso ? (importo * tasso) / (1 - (1 + tasso) ** -rate) : importo / rate;

  let debito = importo;
  return TUTTI_I_MESI.map((mese) => {
    const interessi = mese > 1 ? debito * tasso : 0;
    const siRimborsa = mese > preammortamento + 1 && debito > SALDO_TRASCURABILE;
    const rimborso = siRimborsa ? Math.min(debito, rata - interessi) : 0;
    debito -= rimborso;
    return { interessi, rimborso, debitoResiduo: debito };
  });
};
