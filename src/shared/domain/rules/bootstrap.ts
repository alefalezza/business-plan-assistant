/* Regole del percorso per chi parte con poco: valgono solo se la persona lo ha scelto. */
import { FORMALITY_ADVICE, SAVING_ADVICE } from '../../content/bootstrap.ts';
import { euro, formatDecimal } from '../../formatting.ts';
import type { Plan } from '../../schema/plan.ts';
import {
  hasJob,
  isBootstrapping,
  isEmployee,
  personalMonths,
  relevantFormalities,
  suggestedReserve,
  taxMismatch,
  techniquesToAssess,
} from '../bootstrap.ts';
import { MIN_PERSONAL_RESERVE_MONTHS } from '../thresholds.ts';
import { names, type Rule, type RuleContext } from './types.ts';

const stopAboveReserve = ({ bootstrap, scenarios }: Plan) =>
  bootstrap.cashReserve !== null && scenarios.stopCash !== null && scenarios.stopCash > bootstrap.cashReserve;
const reserveUsed = ({ plan, results }: RuleContext) =>
  results.computable && results.base.minimumCash < (plan.bootstrap.cashReserve ?? 0);
const openFormalities = ({ bootstrap }: Plan) =>
  relevantFormalities(bootstrap).filter((f) => f !== 'employer' && bootstrap.formalities[f] === 'todo');

const reserveAdvice = (c: RuleContext) => {
  const { bootstrap, scenarios } = c.plan;
  if (bootstrap.cashReserve === null)
    return c.results.computable
      ? `Scrivi la cassa che non vuoi toccare. Due mesi di spese fisse e personale sono ${euro(suggestedReserve(c.results))}.`
      : 'Scrivi la cassa che non vuoi toccare, anche se le spese aumentano.';
  if (reserveUsed(c))
    return `Vuoi tenere ${euro(bootstrap.cashReserve)}, ma nel caso base restano ${euro(c.results.base.minimumCash)} al mese ${c.results.base.minimumCashMonth}. Riduci o rinvia una spesa.`;
  return `Ti fermi sotto ${euro(scenarios.stopCash)}, una cifra più alta della riserva: la riserva deve essere almeno uguale.`;
};

const PATH_RULES: Rule[] = [
  {
    id: 'bootstrap-transition',
    step: 'idea',
    severity: 'warning',
    title: 'Passaggio al tempo pieno da definire',
    passed: ({ plan: { bootstrap } }) =>
      bootstrap.currentWork !== '' &&
      (!hasJob(bootstrap) ||
        bootstrap.transition === 'quit' ||
        (bootstrap.transition !== '' && bootstrap.fullTimeRevenue !== null)),
    advice: 'Indica che lavoro hai oggi, se lo tieni e con quali ricavi mensili passeresti al tempo pieno.',
  },
  {
    id: 'bootstrap-quit-before-test',
    step: 'idea',
    severity: 'warning',
    title: 'Lasci il lavoro prima di aver provato la domanda',
    applies: ({ plan: { bootstrap } }) => hasJob(bootstrap) && bootstrap.transition === 'quit',
    passed: ({ gates }) => !!gates.find((g) => g.key === 'demand')?.passed,
    advice: 'Supera prima la verifica nel passo Clienti e mercato, oppure inizia tenendo il lavoro.',
  },
  {
    id: 'bootstrap-personal-savings',
    step: 'idea',
    severity: 'warning',
    title: 'Risparmi di casa da rivedere',
    passed: ({ plan }) => (personalMonths(plan.bootstrap) ?? 0) >= MIN_PERSONAL_RESERVE_MONTHS,
    advice: ({ plan }) => {
      const months = personalMonths(plan.bootstrap);
      return months === null
        ? 'Scrivi spese, altre entrate e risparmi di casa, separati dai soldi dell’impresa.'
        : `Coprono ${formatDecimal(months)} mesi di vita. Un minimo prudente è ${MIN_PERSONAL_RESERVE_MONTHS}.`;
    },
  },
  {
    id: 'bootstrap-cash-reserve',
    step: 'economics',
    severity: 'warning',
    title: ({ plan }) =>
      plan.bootstrap.cashReserve === null ? 'Riserva da non tagliare' : 'La riserva di cassa non è protetta',
    passed: (c) => c.plan.bootstrap.cashReserve !== null && !reserveUsed(c) && !stopAboveReserve(c.plan),
    advice: reserveAdvice,
  },
  {
    id: 'bootstrap-savings',
    step: 'economics',
    severity: 'warning',
    title: 'Modi per spendere meno da valutare',
    passed: ({ plan }) => !techniquesToAssess(plan.bootstrap).length,
    advice: ({ plan }) => `${names(techniquesToAssess(plan.bootstrap).map((t) => SAVING_ADVICE[t]))}.`,
  },
  {
    id: 'bootstrap-employer',
    step: 'decisions',
    severity: ({ plan }) => (plan.bootstrap.currentWork === 'publicEmployee' ? 'critical' : 'warning'),
    title: 'Limiti del lavoro attuale da verificare',
    applies: ({ plan }) => isEmployee(plan.bootstrap),
    passed: ({ plan }) => plan.bootstrap.formalities.employer !== 'todo',
    advice: ({ plan }) =>
      plan.bootstrap.currentWork === 'publicEmployee'
        ? 'Chiedi al tuo ufficio del personale se e come puoi avviare l’attività, prima di aprire.'
        : 'Controlla il contratto: non puoi fare concorrenza al tuo datore di lavoro.',
  },
  {
    id: 'bootstrap-incentives-first',
    step: 'decisions',
    severity: 'warning',
    title: 'Hai aperto senza controllare gli incentivi',
    applies: ({ plan }) => plan.bootstrap.formalities.registration === 'done',
    passed: ({ plan }) => plan.bootstrap.formalities.incentives !== 'todo',
    advice: 'Verifica subito i requisiti: per alcuni incentivi conta la data di avvio.',
  },
  {
    id: 'bootstrap-legal-form',
    step: 'decisions',
    severity: 'warning',
    title: 'Forma giuridica da scegliere',
    passed: ({ plan }) => plan.bootstrap.legalForm !== '',
    advice: 'Cambia quanto rischi di tuo, quanto costa aprire e quante imposte paghi.',
  },
  {
    id: 'bootstrap-tax-regime',
    step: 'decisions',
    severity: 'warning',
    title: 'Forma giuridica e imposte non corrispondono',
    passed: ({ plan }) => !taxMismatch(plan),
    advice: ({ plan }) =>
      `Per la forma scelta, nelle impostazioni avanzate del piano economico seleziona “${plan.economics.taxRegime === 'corporate' ? 'Aliquota unica' : 'Società di capitali: IRES e IRAP'}” e chiedi conferma al commercialista.`,
  },
  {
    id: 'bootstrap-formalities',
    step: 'decisions',
    severity: 'warning',
    title: 'Adempimenti ancora da fare',
    passed: ({ plan }) => !openFormalities(plan).length,
    advice: ({ plan }) => `${names(openFormalities(plan).map((f) => FORMALITY_ADVICE[f]))}.`,
  },
];

export const BOOTSTRAP_RULES: Rule[] = PATH_RULES.map((rule) => ({
  ...rule,
  applies: (c) => isBootstrapping(c.plan) && (rule.applies?.(c) ?? true),
}));
