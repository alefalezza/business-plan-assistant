/* Limiti decisi dalla persona: perdita massima, imprevisti fatali e soglia di cassa per fermarsi. */
import { euro, hasText } from '../formatting.ts';
import type { Plan } from '../schema/plan.ts';
import type { Results } from './analysis.ts';
import { suggestedReserve } from './bootstrap.ts';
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

/** Primo mese dello scenario con meno cassa della soglia, oppure null. */
const triggerMonth = (results: Results, scenario: ScenarioKey, threshold: number) =>
  results[scenario].months.find((m) => m.cash < threshold)?.month ?? null;

/** Che cosa non va nella soglia per fermarsi, oppure null se è a posto. */
const stopCashProblem = (plan: Plan, results: Results, limit: number | null) => {
  const threshold = plan.scenarios.stopCash;
  if (threshold === null)
    return 'Se va male tutto insieme il piano non regge: scrivi sotto quale cassa ti fermi.';
  if (threshold < 0) return 'La soglia per fermarti deve essere almeno zero.';
  const inBase = triggerMonth(results, 'base', threshold);
  const inWorst = triggerMonth(results, 'worst', threshold);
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
  const month = triggerMonth(results, 'worst', threshold);
  return {
    passed: true,
    text: `Se va male tutto insieme, la soglia di ${euro(threshold)} ti ferma in tempo, al mese ${month}.`,
  };
};

/** Vero se nel worst case finisce la cassa o si supera la perdita massima: serve una soglia per fermarsi. */
export const needsStopCash = (plan: Plan, results: Results) =>
  results.computable && (results.worst.minimumCash < 0 || monthOverMaxLoss(plan, results, 'worst') !== null);

/** Vero se la soglia non scatta nel caso base e nel worst case scatta prima della perdita massima. */
export const stopCashWorks = (plan: Plan, results: Results, threshold: number) => {
  const limit = monthOverMaxLoss(plan, results, 'worst');
  const month = triggerMonth(results, 'worst', threshold);
  return (
    threshold > 0 && threshold <= results.base.minimumCash && month !== null && (!limit || month <= limit)
  );
};

const roundDown = (x: number) => Math.floor(x / 100) * 100;

/**
 * Una soglia che non scatta nel caso base e nel worst case ferma prima della perdita massima.
 * Null se non serve o se nessun valore ci riesce.
 */
export const suggestedStopCash = (plan: Plan, results: Results): number | null => {
  if (!needsStopCash(plan, results)) return null;
  const { base, worst } = results;
  const limit = monthOverMaxLoss(plan, results, 'worst');
  const highest = base.minimumCash;
  const lowest = Math.max(
    0,
    Math.min(...worst.months.filter((m) => !limit || m.month <= limit).map((m) => m.cash)),
  );
  // Meglio due mesi di spese; altrimenti a metà tra i due estremi, o il massimo possibile.
  const candidates = [Math.min(suggestedReserve(results), highest), (lowest + highest) / 2, highest];
  return (
    [...candidates.map(roundDown), Math.floor(highest)].find((x) => stopCashWorks(plan, results, x)) ?? null
  );
};
