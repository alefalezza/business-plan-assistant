/* Quanto si rischia e quanto si guadagna in ogni scenario, e se il rischio sta nel limite scelto. */
import { euro } from '../formatting.ts';
import type { Plan } from '../schema/plan.ts';
import type { Results } from './analysis.ts';
import { SCENARIOS, type ScenarioKey } from './levers.ts';
import { monthOverMaxLoss } from './stopPlan.ts';

export interface RiskReturn {
  key: ScenarioKey;
  name: string;
  /** Quanto perdi se ti fermi nel mese peggiore. */
  loss: number;
  /** Utile netto dei tre anni, negativo se è una perdita. */
  profit: number;
  /** Null se la perdita massima non è indicata. */
  withinLimit: boolean | null;
}

export const riskReturn = (plan: Plan, results: Results): RiskReturn[] =>
  SCENARIOS.map(({ key, name }) => ({
    key,
    name,
    loss: results[key].peakLoss,
    profit: results[key].years.reduce((sum, year) => sum + year.netProfit, 0),
    withinLimit: plan.goals.maxLoss === null ? null : monthOverMaxLoss(plan, results, key) === null,
  }));

const baseText = ({ loss, profit }: RiskReturn) => {
  if (profit <= 0) return `Nel caso base rischi fino a ${euro(loss)} e in tre anni non guadagni nulla.`;
  const comparison = loss > profit ? 'rischi più di quanto guadagni' : 'guadagni più di quanto rischi';
  return `Nel caso base rischi fino a ${euro(loss)} per un utile di ${euro(profit)} in tre anni: ${comparison}.`;
};
const limitText = (plan: Plan, results: Results) => {
  const { maxLoss } = plan.goals;
  if (maxLoss === null) return 'Indica nel passo Idea la perdita massima che accetti.';
  const inBase = monthOverMaxLoss(plan, results, 'base');
  if (inBase) return `Superi la perdita che accetti (${euro(maxLoss)}) già nel caso base, al mese ${inBase}.`;
  const inWorst = monthOverMaxLoss(plan, results, 'worst');
  return inWorst
    ? `Se va male tutto insieme superi la perdita che accetti (${euro(maxLoss)}) al mese ${inWorst}.`
    : `Anche se va male tutto insieme resti entro la perdita che accetti (${euro(maxLoss)}).`;
};

/** I soli numeri del caso base. */
export const riskReturnBrief = (plan: Plan, results: Results) => {
  const base = riskReturn(plan, results).find((x) => x.key === 'base') as RiskReturn;
  const outcome = base.profit > 0 ? `${euro(base.profit)} di utile in tre anni` : 'nessun utile in tre anni';
  return `Nel caso base, fino a ${euro(base.loss)} a rischio e ${outcome}.`;
};

/** Il confronto in due frasi. */
export const riskReturnText = (plan: Plan, results: Results) => {
  const base = riskReturn(plan, results).find((x) => x.key === 'base') as RiskReturn;
  return `${baseText(base)} ${limitText(plan, results)}`;
};
