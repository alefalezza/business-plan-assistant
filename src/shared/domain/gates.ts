/* Le tre verifiche per proseguire: criteri letti dal piano, scelta finale alla persona. */
import { euro, formatInteger, hasText, toNumber } from '../formatting.ts';
import { named, type Plan } from '../schema/plan.ts';
import type { Step } from '../steps.ts';
import type { Results } from './analysis.ts';
import { assessStopPlan, fatalShocks, monthOverMaxLoss } from './stopPlan.ts';
import { MIN_INTERVIEWS, MIN_PAYING_CUSTOMERS, MIN_READERS } from './thresholds.ts';

export interface Criterion {
  passed: boolean;
  text: string;
}
export type GateKey = keyof Plan['gates'];
export interface Gate {
  key: GateKey;
  step: Step;
  title: string;
  criteria: Criterion[];
  /** Dove tornare se la verifica non regge. */
  ifFails: { step: Step; text: string };
  passed: boolean;
}

const criterion = (passed: boolean, text: string): Criterion => ({ passed, text });

const testCriterion = ({ proceedThreshold, testResult, stopThreshold }: Plan['market']) => {
  if (!(toNumber(proceedThreshold) > 0) || proceedThreshold === null)
    return criterion(false, 'Soglia della prova da fissare.');
  const shouldStop = testResult !== null && stopThreshold !== null && testResult <= stopThreshold;
  return criterion(
    testResult !== null && testResult >= proceedThreshold,
    `Risultato della prova: ${testResult === null ? 'da inserire' : formatInteger(testResult)}, soglia ${formatInteger(proceedThreshold)}.${shouldStop ? ' Hai raggiunto la soglia per fermarti.' : ''}`,
  );
};

const demandCriteria = ({ market }: Plan) => [
  criterion(
    toNumber(market.interviews) >= MIN_INTERVIEWS,
    `Potenziali clienti ascoltati: ${formatInteger(toNumber(market.interviews))} su almeno ${MIN_INTERVIEWS}.`,
  ),
  testCriterion(market),
  criterion(
    toNumber(market.payingCustomers) >= MIN_PAYING_CUSTOMERS,
    `Clienti che hanno pagato o prenotato: ${formatInteger(toNumber(market.payingCustomers))} su almeno ${MIN_PAYING_CUSTOMERS}.`,
  ),
];

const cashCriterion = ({ computable, base }: Results) => {
  if (!computable) return criterion(false, 'Prezzo e volumi da compilare.');
  return base.minimumCash >= 0
    ? criterion(true, 'Nel caso base, finanziamenti compresi, la cassa non va mai sotto zero.')
    : criterion(
        false,
        `Nel caso base mancano ${euro(base.missingCapital)} al mese ${base.minimumCashMonth}.`,
      );
};

const profitCriterion = ({ computable, base }: Results) =>
  computable && base.firstProfitableYear
    ? criterion(true, `Il caso base è in utile dall’anno ${base.firstProfitableYear}.`)
    : criterion(false, 'Nel caso base nessun utile entro il terzo anno.');

const shocksCriterion = (results: Results) => {
  if (!results.computable) return criterion(false, 'Imprevisti ancora da calcolare.');
  if (results.base.minimumCash < 0)
    return criterion(false, 'Prima di provare gli imprevisti, la cassa deve bastare nel caso base.');
  const fatal = fatalShocks(results);
  return fatal.length
    ? criterion(
        false,
        `Da solo basta a finire la cassa: ${fatal.map((x) => x.lever.name.toLowerCase()).join(', ')}.`,
      )
    : criterion(true, 'Presi uno alla volta, gli imprevisti del worst case non fanno finire la cassa.');
};

const lossCriterion = (plan: Plan, results: Results) => {
  const maxLoss = plan.goals.maxLoss;
  if (maxLoss === null) return criterion(false, 'Perdita massima da indicare nel passo Idea.');
  if (!results.computable) return criterion(false, 'Perdita possibile ancora da calcolare.');
  const month = monthOverMaxLoss(plan, results, 'base');
  return month
    ? criterion(false, `Già nel caso base superi la perdita massima di ${euro(maxLoss)} al mese ${month}.`)
    : criterion(true, `Nel caso base resti entro la perdita massima di ${euro(maxLoss)}.`);
};

const financesCriteria = (plan: Plan, results: Results) => {
  const stopPlan = assessStopPlan(plan, results);
  return [
    cashCriterion(results),
    profitCriterion(results),
    shocksCriterion(results),
    lossCriterion(plan, results),
    criterion(stopPlan.passed, stopPlan.text),
  ];
};

const answersCriterion = (plan: Plan) => {
  const objections = named(plan.objections);
  if (!objections.length) return criterion(false, 'Nessuna critica annotata.');
  const weak = objections.filter((x) => !x.answer.trim() || x.basis === 'hypothesis');
  return weak.length
    ? criterion(
        false,
        `Critiche senza una risposta basata su un fatto o una stima: ${weak.length} su ${objections.length}.`,
      )
    : criterion(true, 'Ogni critica ha una risposta basata su un fatto o una stima.');
};

const objectionsCriteria = (plan: Plan) => {
  const readers = toNumber(plan.gates.objections.readers);
  const hasRequest = hasText(plan.idea.request, 20);
  return [
    criterion(
      readers >= MIN_READERS,
      `Persone che hanno criticato il piano: ${formatInteger(readers)} su almeno ${MIN_READERS}.`,
    ),
    answersCriterion(plan),
    criterion(hasRequest, hasRequest ? 'La richiesta è scritta.' : 'Richiesta da scrivere in una frase.'),
  ];
};

export const assessGates = (plan: Plan, results: Results): Gate[] =>
  (
    [
      {
        key: 'demand',
        step: 'market',
        title: 'Verifica 1. C’è domanda?',
        criteria: demandCriteria(plan),
        ifFails: { step: 'idea', text: 'torna all’idea e cambia cliente, offerta o soluzione' },
      },
      {
        key: 'finances',
        step: 'scenarios',
        title: 'Verifica 2. I conti reggono?',
        criteria: financesCriteria(plan, results),
        ifFails: {
          step: 'economics',
          text: 'torna al piano economico e rivedi offerta, prezzi, costi e scelte tra fare o comprare',
        },
      },
      {
        key: 'objections',
        step: 'validation',
        title: 'Verifica 3. Regge alle critiche?',
        criteria: objectionsCriteria(plan),
        ifFails: {
          step: 'summary',
          text: 'correggi i passi criticati, rileggi il riepilogo e fallo rileggere',
        },
      },
    ] satisfies Omit<Gate, 'passed'>[]
  ).map((v) => ({ ...v, passed: v.criteria.every((c) => c.passed) }));
