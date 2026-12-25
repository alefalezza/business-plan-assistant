/* Regole di validazione del piano: ognuna è un dato, qui si applicano tutte. */
import type { Plan } from '../../schema/plan.ts';
import type { Results } from '../analysis.ts';
import { assessGates, type Gate } from '../gates.ts';
import { BOOTSTRAP_RULES } from './bootstrap.ts';
import { ECONOMICS_RULES } from './economics.ts';
import { IDEA_RULES } from './idea.ts';
import { MARKET_RULES } from './market.ts';
import { RESOURCE_RULES } from './resources.ts';
import { SCENARIO_RULES } from './scenarios.ts';
import type { Rule, RuleContext, RuleOutcome } from './types.ts';
import { DECISION_RULES, GATE_RULES, HYPOTHESIS_RULES } from './validation.ts';

export type { RuleOutcome, Severity } from './types.ts';

export const RULES: readonly Rule[] = [
  ...IDEA_RULES,
  ...MARKET_RULES,
  ...RESOURCE_RULES,
  ...ECONOMICS_RULES,
  ...SCENARIO_RULES,
  ...DECISION_RULES,
  ...HYPOTHESIS_RULES,
  ...GATE_RULES,
  ...BOOTSTRAP_RULES,
];

/** Data di oggi AAAA-MM-GG, nell'ora locale. */
export const localToday = () => new Date().toLocaleDateString('sv');

const resolve = <T extends string>(value: T | ((c: RuleContext) => T), context: RuleContext): T =>
  typeof value === 'function' ? value(context) : value;

export const applyRules = (
  plan: Plan,
  results: Results,
  today = localToday(),
  gates: Gate[] = assessGates(plan, results),
): RuleOutcome[] => {
  const context: RuleContext = { plan, results, gates, today };
  return RULES.filter((rule) => rule.applies?.(context) ?? true).map((rule) => {
    const passed = rule.passed(context);
    return {
      id: rule.id,
      step: rule.step,
      severity: resolve(rule.severity, context),
      title: resolve(rule.title, context),
      passed,
      advice: passed ? '' : resolve(rule.advice, context),
    };
  });
};
