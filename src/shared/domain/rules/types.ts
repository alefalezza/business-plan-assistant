import type { Plan } from '../../schema/plan.ts';
import type { Step } from '../../steps.ts';
import type { Results } from '../analysis.ts';
import type { Gate } from '../gates.ts';

export interface RuleContext {
  plan: Plan;
  results: Results;
  gates: Gate[];
  /** Data di oggi, AAAA-MM-GG. */
  today: string;
}
/** critico = blocca il piano, attenzione = da chiarire. */
export type Severity = 'critical' | 'warning';
type Computed<T> = T | ((context: RuleContext) => T);

export interface Rule {
  /** Identificativo stabile: non cambia se cambia il testo mostrato. */
  id: string;
  step: Step;
  severity: Computed<Severity>;
  title: Computed<string>;
  /** Se falso la regola non si applica e non conta nel totale. */
  applies?: (context: RuleContext) => boolean;
  passed: (context: RuleContext) => boolean;
  /** Cosa fare quando la regola non è superata. */
  advice: Computed<string>;
}

export interface RuleOutcome {
  id: string;
  step: Step;
  severity: Severity;
  title: string;
  passed: boolean;
  /** Vuoto se la regola è superata. */
  advice: string;
}

export const names = (items: readonly { name: string }[]) => items.map((v) => v.name).join(', ');
