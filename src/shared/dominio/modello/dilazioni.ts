/* Effetto sulla cassa dei giorni di attesa per incassare e per pagare. */

const GIORNI_MESE = 30;
const MESI_APERTI = 3; // attese fino a 90 giorni

/** Importo ancora aperto alla fine di ogni mese, se si salda dopo `giorni`. */
const saldiAperti = (importi: readonly number[], giorni: number) =>
  importi.map((_, mese) => {
    let aperto = 0;
    for (let indietro = 0; indietro < MESI_APERTI; indietro++) {
      const quota = Math.max(0, Math.min(1, giorni / GIORNI_MESE - indietro));
      aperto += (importi[mese - indietro] ?? 0) * quota;
    }
    return aperto;
  });

/** Quanto cresce, mese per mese, l'importo ancora aperto. */
export const variazioniAperto = (importi: readonly number[], giorni: number) =>
  saldiAperti(importi, giorni).map((saldo, mese, saldi) => saldo - (saldi[mese - 1] ?? 0));
