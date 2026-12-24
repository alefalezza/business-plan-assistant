/* Il giudizio in una frase mostrato in cima al piano. */
import { euro } from '../formati.ts';
import type { Risultati } from './analisi.ts';
import { imprevistiFatali } from './uscita.ts';

export const giudizio = (risultati: Risultati) => {
  const { base, worst } = risultati;
  if (!risultati.calcolabili)
    return 'Mancano ancora i numeri: compila il piano economico per vedere se regge.';
  if (base.cassaMinima < 0)
    return `Nel caso base la cassa va sotto zero al mese ${base.meseSottoZero}: servono altri ${euro(base.capitaleMancante)}.`;
  if (!base.primoAnnoInUtile)
    return 'Nel caso base la cassa basta, ma l’attività non arriva in utile entro 36 mesi.';
  if (worst.cassaMinima < 0) {
    const tenuta = imprevistiFatali(risultati).length
      ? 'Regge nel caso base, ma basta un solo imprevisto a finire la cassa.'
      : 'Regge nel caso base e a ogni imprevisto preso da solo.';
    return `${tenuta} Se va male tutto insieme la cassa finisce al mese ${worst.meseSottoZero}.`;
  }
  return `Regge anche nel worst case: la cassa non scende sotto ${euro(worst.cassaMinima)}.`;
};
