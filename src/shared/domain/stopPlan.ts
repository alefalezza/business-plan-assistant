/* Limiti decisi dalla persona: perdita massima, imprevisti fatali e soglia di cassa per fermarsi. */
import { euro, hasText } from '../formatting.ts';
import type { Plan } from '../schema/plan.ts';
import type { Results } from './analysis.ts';
import type { ScenarioKey } from './levers.ts';

const TOLERANCE = 0.5;

/** Primo mese dello scenario in cui si supera la perdita massima, oppure null. */
export const monthOverMaxLoss = (plan: Plan, results: Results, scenario: ScenarioKey) => {
  const maxLoss = plan.goals.maxLoss;
  if (!results.computable || maxLoss === null) return null;
  return results[scenario].months.find((m) => m.loss > maxLoss + TOLERANCE)?.month ?? null;
};

/** Imprevisti del worst case che, da soli, portano la cassa sotto zero. */
export const fatalShocks = (results: Results) =>
  results.computable && results.base.minimumCash >= 0 ? results.shocks.filter((x) => x.minimumCash < 0) : [];

/** Che cosa non va nella soglia per fermarsi, oppure null se è a posto. */
const stopCashProblem = (plan: Plan, results: Results, limit: number | null) => {
  const threshold = plan.scenarios.stopCash;
  if (threshold === null)
    return 'Se va male tutto insieme il piano non regge: scrivi sotto quale cassa ti fermi.';
  if (threshold < 0) return 'La soglia per fermarti deve essere almeno zero.';
  const triggerMonth = (scenario: ScenarioKey) =>
    results[scenario].months.find((m) => m.cash < threshold)?.month ?? null;
  const inBase = triggerMonth('base');
  const inWorst = triggerMonth('worst');
  if (inBase)
    return `La soglia di ${euro(threshold)} scatta anche nel caso base, al mese ${inBase}: abbassala.`;
  if (limit && (!inWorst || inWorst > limit)) {
    const trigger = inWorst ? `scatta al mese ${inWorst}` : 'non scatta';
    return `La soglia di ${euro(threshold)} ${trigger}, ma superi la perdita massima già al mese ${limit}: alzala.`;
  }
  if (!hasText(plan.scenarios.contingencyPlan, 30))
    return `La soglia di ${euro(threshold)} scatta in tempo, al mese ${inWorst}. Scrivi cosa fai quando la raggiungi.`;
  return null;
};

/**
 * Soglia per fermarsi. Nel worst case peggiora tutto insieme: non si chiede che la cassa basti,
 * ma che una soglia scritta prima scatti in tempo e non scatti per errore nel caso base.
 */
export const assessStopPlan = (plan: Plan, results: Results): { passed: boolean; text: string } => {
  if (!results.computable) return { passed: false, text: 'Soglia per fermarsi ancora da valutare.' };
  const limit = monthOverMaxLoss(plan, results, 'worst');
  if (results.worst.minimumCash >= 0 && !limit)
    return {
      passed: true,
      text: 'Anche se va male tutto insieme, la cassa basta e resti entro la perdita massima.',
    };
  const problem = stopCashProblem(plan, results, limit);
  if (problem) return { passed: false, text: problem };
  const threshold = plan.scenarios.stopCash as number;
  const month = results.worst.months.find((m) => m.cash < threshold)?.month ?? null;
  return {
    passed: true,
    text: `Se va male tutto insieme, la soglia di ${euro(threshold)} ti ferma in tempo, al mese ${month}.`,
  };
};
