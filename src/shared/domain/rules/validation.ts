/* Regole sui passi Decisioni e Validazione. */
import { named, type Plan } from '../../schema/plan.ts';
import type { GateKey } from '../gates.ts';
import { MIN_HYPOTHESES } from '../thresholds.ts';
import { unconfirmed } from '../unconfirmed.ts';
import { names, type Rule, type RuleContext } from './types.ts';

const hypotheses = (plan: Plan) => named(plan.hypotheses);
const openHypotheses = (plan: Plan) =>
  hypotheses(plan).filter((x) => x.outcome === 'pending' || x.outcome === 'running');

const openDecisions = (plan: Plan) => named(plan.decisions).filter((x) => x.status !== 'made');
const withoutReason = (plan: Plan) =>
  named(plan.decisions).filter((x) => x.status === 'made' && !x.reason.trim());
const incompleteDecisive = (plan: Plan) =>
  openHypotheses(plan).filter(
    (x) =>
      x.importance === '3' &&
      !(x.stopIf.trim() && x.cost !== null && x.dueDate && (x.unlocks.trim() || x.unlockedAmount !== null)),
  );
const overdue = ({ plan, today }: RuleContext) =>
  openHypotheses(plan).filter((x) => x.dueDate && x.dueDate < today);
const unconfirmedDecisive = (plan: Plan) =>
  hypotheses(plan).filter((x) => x.importance === '3' && x.outcome !== 'confirmed');
const refuted = (plan: Plan) => hypotheses(plan).filter((x) => x.outcome === 'refuted');
const withoutSource = (plan: Plan) =>
  hypotheses(plan).filter((x) => (x.basis !== 'hypothesis' || x.outcome === 'confirmed') && !x.source.trim());
const unconfirmedFacts = (plan: Plan) =>
  hypotheses(plan).filter((x) => x.basis === 'fact' && x.outcome !== 'confirmed');

export const DECISION_RULES: Rule[] = [
  {
    id: 'decisions-recorded',
    step: 'decisions',
    severity: 'warning',
    title: 'Nessuna decisione registrata',
    passed: ({ plan }) => named(plan.decisions).length > 0,
    advice: 'Annota le scelte importanti e il motivo: ti serviranno quando le cose cambiano.',
  },
  {
    id: 'open-decisions',
    step: 'decisions',
    severity: 'warning',
    title: 'Decisioni ancora aperte',
    passed: ({ plan }) => !openDecisions(plan).length,
    advice: ({ plan }) => names(openDecisions(plan)),
  },
  {
    id: 'decisions-with-reason',
    step: 'decisions',
    severity: 'warning',
    title: 'Decisione senza motivo',
    passed: ({ plan }) => !withoutReason(plan).length,
    advice: ({ plan }) => names(withoutReason(plan)),
  },
];

export const HYPOTHESIS_RULES: Rule[] = [
  {
    id: 'hypotheses-written',
    step: 'validation',
    severity: 'warning',
    title: 'Poche ipotesi scritte',
    passed: ({ plan }) => hypotheses(plan).length >= MIN_HYPOTHESES,
    advice: 'Elenca almeno tre cose che devono essere vere perché il piano funzioni.',
  },
  {
    id: 'hypotheses-with-test',
    step: 'validation',
    severity: 'warning',
    title: 'Ipotesi senza prova o senza soglia',
    passed: ({ plan }) => hypotheses(plan).every((x) => x.test.trim() && x.proceedIf.trim()),
    advice: 'Per ognuna scrivi come la verifichi e il risultato atteso.',
  },
  {
    id: 'decisive-tests-complete',
    step: 'validation',
    severity: 'warning',
    title: 'Prove decisive incomplete',
    passed: ({ plan }) => !incompleteDecisive(plan).length,
    advice: ({ plan }) =>
      `${names(incompleteDecisive(plan))}. Servono risultato per fermarsi, costo, scadenza e spesa che la prova sblocca.`,
  },
  {
    id: 'overdue-tests',
    step: 'validation',
    severity: 'warning',
    title: 'Prove scadute',
    passed: (c) => !overdue(c).length,
    advice: (c) => `${names(overdue(c))}. Chiudile o riprogrammale.`,
  },
  {
    id: 'decisive-confirmed',
    step: 'validation',
    severity: 'warning',
    title: 'Ipotesi decisive non confermate',
    passed: ({ plan }) => hypotheses(plan).length > 0 && !unconfirmedDecisive(plan).length,
    advice: ({ plan }) => names(unconfirmedDecisive(plan)) || 'Segna quali sono decisive.',
  },
  {
    id: 'hypotheses-refuted',
    step: 'validation',
    severity: 'critical',
    title: 'Ipotesi smentita',
    passed: ({ plan }) => !refuted(plan).length,
    advice: ({ plan }) => {
      const list = refuted(plan).map(
        (x) => x.name + (x.unlocks.trim() ? ` (non spendere per: ${x.unlocks.trim()})` : ''),
      );
      return `${list.join(', ')}. Aggiorna il piano di conseguenza.`;
    },
  },
  {
    id: 'sources',
    step: 'validation',
    severity: 'warning',
    title: 'Fatti o stime senza fonte',
    passed: ({ plan }) => !withoutSource(plan).length,
    advice: ({ plan }) => `${names(withoutSource(plan))}. Senza una fonte resta un’ipotesi.`,
  },
  {
    id: 'facts-confirmed',
    step: 'validation',
    severity: 'warning',
    title: 'Fatti non ancora confermati',
    passed: ({ plan }) => !unconfirmedFacts(plan).length,
    advice: ({ plan }) => `${names(unconfirmedFacts(plan))}. È un fatto solo se la verifica l’ha confermato.`,
  },
  {
    id: 'ai-proposals-confirmed',
    step: 'validation',
    severity: 'warning',
    title: 'Proposte dell’IA da verificare',
    passed: ({ plan }) => !unconfirmed(plan).length,
    advice: ({ plan }) =>
      `Sono ${unconfirmed(plan).length}. Restano ipotesi finché non controlli la fonte o il calcolo.`,
  },
];

const gateOf = ({ gates }: RuleContext, key: GateKey) => gates.find((v) => v.key === key);
const proceedWithoutPassing = (key: GateKey, step: Rule['step']): Rule => ({
  id: `proceed-without-${key}`,
  step,
  severity: 'critical',
  title: 'Prosegui con una verifica non superata',
  passed: (c) =>
    c.plan.gates[key].decision !== 'proceed' || !!gateOf(c, key)?.passed || !!c.plan.gates[key].reason.trim(),
  advice: (c) => `${gateOf(c, key)?.title} Scrivi perché vai avanti lo stesso.`,
});

export const GATE_RULES: Rule[] = [
  proceedWithoutPassing('demand', 'market'),
  proceedWithoutPassing('finances', 'scenarios'),
  proceedWithoutPassing('objections', 'validation'),
  {
    id: 'objections-passed',
    step: 'validation',
    severity: 'warning',
    title: 'Il piano non ha ancora superato le critiche',
    passed: (c) => !!gateOf(c, 'objections')?.passed,
    advice: (c) =>
      (gateOf(c, 'objections')?.criteria ?? [])
        .filter((x) => !x.passed)
        .map((x) => x.text)
        .join(' '),
  },
];
