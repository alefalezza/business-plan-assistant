/* Il giudizio in una frase mostrato in cima al piano. */
import { euro } from '../formatting.ts';
import type { Results } from './analysis.ts';
import { fatalShocks } from './stopPlan.ts';

export const verdict = (results: Results) => {
  const { base, worst } = results;
  if (!results.computable) return 'Mancano ancora i numeri: compila il piano economico per vedere se regge.';
  if (base.minimumCash < 0)
    return `Nel caso base la cassa va sotto zero al mese ${base.firstNegativeMonth}: servono altri ${euro(base.missingCapital)}.`;
  if (!base.firstProfitableYear)
    return 'Nel caso base la cassa basta, ma l’attività non arriva in utile entro 36 mesi.';
  if (worst.minimumCash < 0) {
    const resilience = fatalShocks(results).length
      ? 'Regge nel caso base, ma basta un solo imprevisto a finire la cassa.'
      : 'Regge nel caso base e a ogni imprevisto preso da solo.';
    return `${resilience} Se va male tutto insieme la cassa finisce al mese ${worst.firstNegativeMonth}.`;
  }
  return `Regge anche nel worst case: la cassa non scende sotto ${euro(worst.minimumCash)}.`;
};
