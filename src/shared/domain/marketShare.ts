import { toNumber } from '../formatting.ts';
import type { Plan } from '../schema/plan.ts';
import type { Results } from './analysis.ts';

/** Clienti attivi richiesti dal mese migliore e loro quota (%) sui potenziali, oppure null se mancano i dati. */
export const marketShare = ({ market }: Plan, { computable, base }: Results) => {
  const potentialCustomers = toNumber(market.potentialCustomers);
  const frequency = toNumber(market.purchasesPerMonth);
  if (!computable || !potentialCustomers || !frequency) return null;
  const customers = base.peakUnits / frequency;
  return { customers, percentage: (customers / potentialCustomers) * 100 };
};
