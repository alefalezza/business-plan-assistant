import { euro, formatDecimal, toNumber } from '../../formatting.ts';
import { named, type Plan } from '../../schema/plan.ts';
import { COMPETITOR_PRICE_MARGIN, RESERVE_MONTHS, SIGNIFICANT_VAT_CREDIT } from '../thresholds.ts';
import { names, type Rule, type RuleContext } from './types.ts';

const OFFERING_DESCRIPTION = {
  '': '',
  product: 'un prodotto',
  service: 'un servizio',
  mix: 'prodotti e servizi',
};

const priced = (plan: Plan) => plan.economics.revenueLines.filter((l) => toNumber(l.price) > 0);
const sellingAtLoss = (plan: Plan) =>
  priced(plan).filter((l) => toNumber(l.price) <= toNumber(l.variableCost));
const expectedTypes = ({ idea }: Plan) =>
  idea.offering === 'mix' ? ['product', 'service'] : [idea.offering];
const finalVatPosition = ({ results }: RuleContext) => results.base.months.at(-1)?.vatPosition ?? 0;
const monthsShortOfHours = ({ results }: RuleContext) =>
  results.base.months.filter((m) => m.hoursNeeded > m.hoursAvailable + 0.01);
const undecided = (plan: Plan) => named(plan.economics.makeOrBuy).filter((x) => x.choice === 'undecided');
const outsourcedCore = (plan: Plan) =>
  named(plan.economics.makeOrBuy).filter((x) => x.choice === 'buy' && x.isCore === 'yes');
const minimumReserve = ({ results }: RuleContext) => {
  const firstYear = results.base.years[0];
  return firstYear ? ((firstYear.staffCost + firstYear.fixedCosts) / 12) * RESERVE_MONTHS : 0;
};
const lowestPrice = (plan: Plan) =>
  Math.min(...plan.economics.revenueLines.filter((l) => toNumber(l.price)).map((l) => toNumber(l.price)));

const computable = ({ results }: RuleContext) => results.computable;

const ACCOUNT_RULES: Rule[] = [
  {
    id: 'vat-regime',
    step: 'economics',
    severity: 'critical',
    title: 'IVA da scegliere',
    passed: ({ plan }) => plan.economics.vatRegime !== '',
    advice: 'Finché non scegli il regime, la cassa non considera l’IVA.',
  },
  {
    id: 'vat-credit',
    step: 'economics',
    severity: 'warning',
    title: 'Credito IVA che non rientra',
    passed: (c) =>
      c.plan.economics.vatRegime === '' ||
      c.plan.economics.vatRegime === 'none' ||
      c.results.base.maxVatCredit < SIGNIFICANT_VAT_CREDIT ||
      finalVatPosition(c) > -SIGNIFICANT_VAT_CREDIT,
    advice: (c) =>
      `Dopo 36 mesi hai ancora ${euro(-finalVatPosition(c))} di IVA a credito. Chiedi al commercialista se puoi compensarla o chiederne il rimborso.`,
  },
  {
    id: 'consistent-revenue-lines',
    step: 'economics',
    severity: 'warning',
    title: 'Le linee di ricavo non corrispondono all’idea',
    passed: ({ plan }) => {
      const types = new Set<string>(priced(plan).map((l) => l.type));
      const expectedValues = expectedTypes(plan);
      return (
        plan.idea.offering === '' ||
        (expectedValues.length === types.size && expectedValues.every((t) => types.has(t)))
      );
    },
    advice: ({ plan }) =>
      `Nell’idea hai scelto ${OFFERING_DESCRIPTION[plan.idea.offering]}. Controlla il tipo di ogni linea.`,
  },
  {
    id: 'selling-at-a-loss',
    step: 'economics',
    severity: 'critical',
    title: 'Vendi in perdita',
    passed: ({ plan }) => !sellingAtLoss(plan).length,
    advice: ({ plan }) =>
      `Il prezzo non copre il costo variabile: ${sellingAtLoss(plan)
        .map((l) => l.name || 'linea senza nome')
        .join(', ')}.`,
  },
  {
    id: 'variable-cost',
    step: 'economics',
    severity: 'warning',
    title: 'Costo variabile non indicato',
    passed: ({ plan }) =>
      plan.economics.revenueLines.every((l) => !toNumber(l.price) || l.variableCost !== null),
    advice: 'Se è davvero zero, scrivi 0.',
  },
  {
    id: 'staff-cost',
    step: 'economics',
    severity: 'warning',
    title: 'Nessun costo per il personale',
    passed: ({ plan }) => plan.economics.staff.some((x) => toNumber(x.grossSalary) > 0),
    advice: 'Conta anche il tuo compenso, altrimenti il piano sembra migliore di com’è.',
  },
  {
    id: 'fixed-costs',
    step: 'economics',
    severity: 'warning',
    title: 'Nessuna spesa fissa',
    passed: ({ plan }) => plan.economics.fixedCosts.some((x) => toNumber(x.amount) > 0),
    advice: 'Controlla sede, utenze, marketing, commercialista e assicurazioni.',
  },
  {
    id: 'working-hours',
    step: 'economics',
    severity: 'warning',
    title: 'Mancano ore di lavoro',
    passed: (c) =>
      !monthsShortOfHours(c).length || !c.plan.economics.staff.some((x) => toNumber(x.monthlyHours) > 0),
    advice: (c) =>
      `Dal mese ${monthsShortOfHours(c)[0]?.month} servono più ore di quelle disponibili. Aggiungi personale o riduci i volumi: i conti non lo correggono.`,
  },
  {
    id: 'make-or-buy',
    step: 'economics',
    severity: 'warning',
    title: 'Fare o comprare: scelta aperta',
    passed: ({ plan }) => !undecided(plan).length,
    advice: ({ plan }) => `${names(undecided(plan))}. Finché non scegli, il costo non è nei conti.`,
  },
  {
    id: 'core-business',
    step: 'economics',
    severity: 'warning',
    title: 'Affidi ad altri il cuore del business',
    passed: ({ plan }) => !outsourcedCore(plan).length,
    advice: ({ plan }) => `${names(outsourcedCore(plan))}. Valuta come mantenere controllo e competenze.`,
  },
  {
    id: 'base-case-cash',
    step: 'economics',
    severity: 'critical',
    title: 'La cassa non basta nel caso base',
    passed: ({ results }) => results.base.minimumCash >= 0,
    advice: ({ results: { base } }) =>
      `Mancano ${euro(base.missingCapital)} al mese ${base.minimumCashMonth}.`,
  },
  {
    id: 'profit-within-36-months',
    step: 'economics',
    severity: 'critical',
    title: 'Nessun utile in 36 mesi',
    passed: ({ results }) => results.base.firstProfitableYear !== null,
    advice: 'Rivedi prezzo, margine o costi fissi.',
  },
  {
    id: 'cash-reserve',
    step: 'economics',
    severity: 'warning',
    title: 'Riserva di cassa sottile',
    passed: (c) => c.results.base.minimumCash >= minimumReserve(c),
    advice: (c) =>
      `Al minimo restano ${euro(c.results.base.minimumCash)}. Due mesi di spese fisse e personale sono ${euro(minimumReserve(c))}.`,
  },
  {
    id: 'capped-growth',
    step: 'economics',
    severity: 'warning',
    title: 'Crescita senza un limite',
    passed: ({ plan }) =>
      plan.economics.revenueLines.every((l) => !(toNumber(l.growth) > 0) || toNumber(l.maxUnits) > 0),
    advice: 'Indica il volume massimo che puoi servire.',
  },
  {
    id: 'price-vs-competitors',
    step: 'economics',
    severity: 'warning',
    title: 'Prezzo sopra i concorrenti',
    applies: ({ plan }) => toNumber(plan.market.competitorPrice) > 0,
    passed: ({ plan }) =>
      lowestPrice(plan) <= toNumber(plan.market.competitorPrice) * COMPETITOR_PRICE_MARGIN,
    advice: ({ plan }) =>
      `Il tuo prezzo più basso è ${formatDecimal(lowestPrice(plan))} €, il loro ${formatDecimal(toNumber(plan.market.competitorPrice))} €. Serve una differenza che lo giustifichi.`,
  },
];

export const ECONOMICS_RULES: Rule[] = [
  {
    id: 'price-and-volume',
    step: 'economics',
    severity: 'critical',
    title: 'Mancano prezzo o volumi',
    passed: computable,
    advice: 'Compila almeno una linea di ricavo.',
  },
  ...ACCOUNT_RULES.map((rule) => ({
    ...rule,
    applies: (c: RuleContext) => computable(c) && (rule.applies?.(c) ?? true),
  })),
];
