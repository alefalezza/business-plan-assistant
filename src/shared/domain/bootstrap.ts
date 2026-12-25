/* Conti e controlli del percorso per chi parte con poco. */
import { toNumber } from '../formatting.ts';
import { type Bootstrap, FORMALITIES, type Formality, SAVING_TECHNIQUES } from '../schema/bootstrap.ts';
import type { Plan } from '../schema/plan.ts';
import type { Results } from './analysis.ts';
import { RESERVE_MONTHS } from './thresholds.ts';

export const isBootstrapping = ({ bootstrap }: Plan) => bootstrap.enabled === 'yes';
export const hasJob = ({ currentWork }: Bootstrap) => currentWork !== '' && currentWork !== 'none';
export const isEmployee = ({ currentWork }: Bootstrap) =>
  currentWork === 'employee' || currentWork === 'publicEmployee';

/** Mesi di vita coperti dai risparmi di casa. Infinito se le altre entrate bastano, null se mancano i dati. */
export const personalMonths = ({ livingCosts, otherIncome, personalSavings }: Bootstrap) => {
  if (livingCosts === null) return null;
  const monthlyGap = livingCosts - toNumber(otherIncome);
  if (monthlyGap <= 0) return Number.POSITIVE_INFINITY;
  return personalSavings === null ? null : Math.max(0, personalSavings) / monthlyGap;
};

/** Primo mese del caso base con i ricavi che la persona ha fissato per passare al tempo pieno, oppure null. */
export const fullTimeMonth = ({ bootstrap: { fullTimeRevenue } }: Plan, { computable, base }: Results) =>
  computable && fullTimeRevenue !== null && fullTimeRevenue > 0
    ? (base.months.find((m) => m.revenue >= fullTimeRevenue)?.month ?? null)
    : null;

/** Alcuni mesi di spese fisse e personale del primo anno (€). */
export const suggestedReserve = ({ base }: Results) => {
  const firstYear = base.years[0];
  return firstYear ? ((firstYear.staffCost + firstYear.fixedCosts) / 12) * RESERVE_MONTHS : 0;
};

export const techniquesToAssess = ({ savings }: Bootstrap) => SAVING_TECHNIQUES.filter((t) => !savings[t]);

/** Gli adempimenti che riguardano questa persona. */
export const relevantFormalities = (bootstrap: Bootstrap): Formality[] =>
  FORMALITIES.filter((f) => f !== 'employer' || isEmployee(bootstrap));

/** Vero se la forma giuridica scelta non va d'accordo con le imposte usate nei conti. */
export const taxMismatch = ({ bootstrap: { legalForm }, economics: { taxRegime } }: Plan) => {
  if (legalForm === '' || legalForm === 'other') return false;
  const isCompany = legalForm === 'srl' || legalForm === 'srls';
  return isCompany !== (taxRegime === 'corporate');
};
