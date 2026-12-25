import { formatSigned } from '../../formatting.ts';
import { assessStopPlan, fatalShocks, monthOverMaxLoss } from '../stopPlan.ts';
import type { Rule, RuleContext } from './types.ts';

const overMaxLossInBase = ({ plan, results }: RuleContext) => monthOverMaxLoss(plan, results, 'base');

export const SCENARIO_RULES: Rule[] = [
  {
    id: 'single-shock',
    step: 'scenarios',
    severity: 'critical',
    title: 'Basta un solo imprevisto a finire la cassa',
    applies: ({ results }) => results.computable,
    passed: ({ results }) => !fatalShocks(results).length,
    advice: ({ results }) => {
      const list = fatalShocks(results).map(
        ({ lever, value, firstNegativeMonth }) =>
          `${lever.name} (${formatSigned(value)}${lever.unit}): cassa sotto zero al mese ${firstNegativeMonth}`,
      );
      return `${list.join('. ')}. Aumenta la riserva o riduci il rischio.`;
    },
  },
  {
    id: 'stop-threshold',
    step: 'scenarios',
    severity: 'critical',
    title: 'Manca una soglia utile per fermarsi',
    applies: ({ results }) => results.computable,
    passed: ({ plan, results }) => assessStopPlan(plan, results).passed,
    advice: ({ plan, results }) => assessStopPlan(plan, results).text,
  },
  {
    id: 'base-case-loss',
    step: 'scenarios',
    severity: 'critical',
    title: 'Anche nel caso base superi la perdita massima',
    passed: (c) => !overMaxLossInBase(c),
    advice: (c) =>
      `Succede al mese ${overMaxLossInBase(c)}. Riduci investimenti, prestito o spese iniziali, oppure rivedi il limite.`,
  },
];
