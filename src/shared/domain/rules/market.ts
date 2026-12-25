import { formatDecimal, hasText, toNumber } from '../../formatting.ts';
import { named, type Plan } from '../../schema/plan.ts';
import { marketShare } from '../marketShare.ts';
import {
  CRITICAL_MARKET_SHARE,
  MIN_COMPETITORS,
  MIN_INTERVIEWS,
  MIN_PAYING_CUSTOMERS,
  WARNING_MARKET_SHARE,
} from '../thresholds.ts';
import { names, type Rule, type RuleContext } from './types.ts';

const withoutComparison = (plan: Plan) => named(plan.competitors).filter((x) => !x.advantage.trim());
const missingTestDetails = ({ market }: Plan) =>
  [
    market.stopThreshold === null && 'risultato per fermarsi',
    market.testCost === null && 'costo',
    !market.testDueDate && 'scadenza',
    !market.testUnlocks.trim() && 'spesa che sblocca',
  ].filter((x) => x !== false);
const share = ({ plan, results }: RuleContext) => marketShare(plan, results)?.percentage ?? 0;

export const MARKET_RULES: Rule[] = [
  {
    id: 'target-customer',
    step: 'market',
    severity: 'critical',
    title: 'Cliente troppo generico',
    passed: ({ plan }) => hasText(plan.idea.targetCustomer, 30),
    advice: 'Indica chi è, dove si trova e cosa usa oggi.',
  },
  {
    id: 'potential-customers',
    step: 'market',
    severity: 'warning',
    title: 'Numero di clienti potenziali assente',
    passed: ({ plan }) => toNumber(plan.market.potentialCustomers) > 0,
    advice: 'Stimalo dalla tua zona o dal tuo settore, e annota la fonte.',
  },
  {
    id: 'competitors-analyzed',
    step: 'market',
    severity: 'warning',
    title: 'Pochi concorrenti analizzati',
    passed: ({ plan }) => named(plan.competitors).length >= MIN_COMPETITORS,
    advice: 'Indicane almeno due. Anche “fare da sé” è un concorrente.',
  },
  {
    id: 'competitor-comparison',
    step: 'market',
    severity: 'warning',
    title: 'Manca il confronto con un concorrente',
    passed: ({ plan }) => !withoutComparison(plan).length,
    advice: ({ plan }) => `${names(withoutComparison(plan))}. Scrivi perché un cliente sceglierebbe te.`,
  },
  {
    id: 'interviews',
    step: 'market',
    severity: 'warning',
    title: 'Poche conversazioni con i clienti',
    passed: ({ plan }) => toNumber(plan.market.interviews) >= MIN_INTERVIEWS,
    advice: ({ plan }) =>
      `Ne hai ${toNumber(plan.market.interviews)}. Arriva almeno a ${MIN_INTERVIEWS} prima di investire.`,
  },
  {
    id: 'paying-customers',
    step: 'market',
    severity: 'critical',
    title: 'Nessuno ha ancora pagato',
    passed: ({ plan }) => toNumber(plan.market.payingCustomers) >= MIN_PAYING_CUSTOMERS,
    advice: 'Cerca un preordine, un acconto o una vendita di prova.',
  },
  {
    id: 'test-with-threshold',
    step: 'market',
    severity: 'warning',
    title: 'Prova senza una soglia',
    passed: ({ plan }) => toNumber(plan.market.proceedThreshold) > 0,
    advice: 'Prima di provare a vendere, scrivi quale risultato considererai un successo.',
  },
  {
    id: 'test-succeeded',
    step: 'market',
    severity: 'critical',
    title: 'La prova non ha raggiunto la soglia',
    passed: ({ plan: { market } }) =>
      !(toNumber(market.proceedThreshold) > 0) ||
      market.testResult === null ||
      market.testResult >= toNumber(market.proceedThreshold),
    advice: ({ plan: { market } }) =>
      market.stopThreshold !== null && toNumber(market.testResult) <= market.stopThreshold
        ? 'Hai raggiunto la soglia per fermarti che avevi fissato: non spendere altro su questa versione dell’idea.'
        : 'Non abbassare la soglia adesso: cambia cliente, offerta o prezzo e riprova.',
  },
  {
    id: 'test-complete',
    step: 'market',
    severity: 'warning',
    title: 'Prova della domanda incompleta',
    passed: ({ plan }) => !missingTestDetails(plan).length,
    advice: ({ plan }) => `Manca: ${missingTestDetails(plan).join(', ')}.`,
  },
  {
    id: 'consistent-thresholds',
    step: 'market',
    severity: 'critical',
    title: 'Soglie della prova invertite',
    passed: ({ plan: { market } }) =>
      market.stopThreshold === null ||
      !(toNumber(market.proceedThreshold) > 0) ||
      market.stopThreshold < toNumber(market.proceedThreshold),
    advice: 'Il risultato per fermarsi deve essere più basso di quello per proseguire.',
  },
  {
    id: 'test-overdue',
    step: 'market',
    severity: 'warning',
    title: 'Prova della domanda scaduta',
    passed: ({ plan: { market }, today }) =>
      !market.testDueDate || market.testDueDate >= today || market.testResult !== null,
    advice: 'Inserisci il risultato ottenuto, oppure decidi perché serve altro tempo.',
  },
  {
    id: 'market-share',
    step: 'market',
    severity: (c) => (share(c) > CRITICAL_MARKET_SHARE ? 'critical' : 'warning'),
    title: (c) => `Il piano richiede il ${formatDecimal(share(c))}% dei clienti potenziali`,
    applies: ({ plan, results }) => marketShare(plan, results) !== null,
    passed: (c) => share(c) <= WARNING_MARKET_SHARE,
    advice: 'Sopra il 10% serve una prova solida. Riduci i volumi o allarga il mercato.',
  },
];
