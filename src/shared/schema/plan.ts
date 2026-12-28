/* Schema del piano: struttura, valori iniziali e lettura sicura di dati salvati o importati. */
import { z } from 'zod';
import type { LeverKey } from '../domain/levers.ts';
import { bootstrapSchema } from './bootstrap.ts';
import { proposableField } from './proposableFields.ts';
import { type Proposal, parseSavedProposal } from './proposals.ts';
import {
  type EconomicSection,
  type GeneralSection,
  type Item,
  isEconomic,
  itemSchema,
  options,
  SECTION_KEYS,
  type Section,
} from './sections.ts';
import { anything, choice, date, listOf, object, optionalNumber, text } from './values.ts';

export const BUSINESS_TYPES = {
  retail: 'Negozio, bar o ristorante',
  services: 'Servizi e consulenza',
  online: 'Vendita online',
  production: 'Artigianato o produzione',
  subscription: 'Abbonamenti o software',
  other: 'Altro',
} as const;
export type BusinessType = keyof typeof BUSINESS_TYPES;

export const OFFERING_OPTIONS = options(
  ['', 'Da scegliere'],
  ['product', 'Un prodotto'],
  ['service', 'Un servizio'],
  ['mix', 'Prodotti e servizi insieme'],
);
export const VAT_REGIMES = options(
  ['', 'Da scegliere'],
  ['quarterly', 'Versamento ogni trimestre'],
  ['monthly', 'Versamento ogni mese'],
  ['none', 'Non applico l’IVA, per esempio in regime forfettario'],
);
export const TAX_REGIMES = options(
  ['corporate', 'Società di capitali: IRES e IRAP'],
  ['flat', 'Aliquota unica'],
);
export const GATE_DECISIONS = options(
  ['undecided', 'Da decidere'],
  ['proceed', 'Proseguo'],
  ['revise', 'Correggo'],
  ['stop', 'Mi fermo'],
);

export const MAX_ITEMS = 100;
export const MAX_MESSAGES = 60;
const MAX_PROPOSALS = 20;
const MAX_SOURCES = 20;
const MAX_MESSAGE_LENGTH = 20_000;

const newId = () => `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const defaultStartMonth = () => `${new Date().getFullYear() + 1}-01`;
const items = <S extends Section>(section: S, initial: unknown[] = []) =>
  listOf(itemSchema(section), MAX_ITEMS, initial);
const values = <V extends string>(options: readonly { value: V }[]) => options.map((o) => o.value);

/** Come `Proposal`: le proposte non leggibili vengono scartate. */
const PROPOSAL_JSON_SCHEMA = {
  type: 'object',
  properties: {
    section: { type: 'string', enum: ['field', ...SECTION_KEYS] },
    action: { type: 'string', enum: ['add', 'update'] },
    reference: { type: 'string' },
    reason: { type: 'string' },
    item: { type: 'object', additionalProperties: { type: ['string', 'number'] } },
    status: { type: 'string', enum: ['accepted', 'rejected'] },
  },
  required: ['section', 'action', 'reference', 'reason', 'item'],
  additionalProperties: false,
};

const messageSchema = object({
  /** Chi scrive: user è la persona, assistant il consulente. */
  role: choice<'assistant' | 'user'>(['assistant', 'user'], 'assistant'),
  text: text(MAX_MESSAGE_LENGTH),
  proposals: listOf(z.unknown(), MAX_PROPOSALS)
    .transform((a) => a.map(parseSavedProposal).filter((p): p is Proposal => p !== null))
    .meta({ type: 'array', maxItems: MAX_PROPOSALS, items: PROPOSAL_JSON_SCHEMA }),
  sources: listOf(object({ url: text(), title: text() }), MAX_SOURCES),
});

const economicsSchema = object({
  revenueLines: items('revenueLines', [{}]),
  fixedCosts: items('fixedCosts'),
  staff: items('staff'),
  investments: items('investments'),
  makeOrBuy: items('makeOrBuy'),
  /** Primo mese del piano, AAAA-MM. */
  startMonth: anything()
    .transform((v) => (/^\d{4}-\d{2}$/.test(String(v ?? '')) ? String(v) : defaultStartMonth()))
    .meta({ type: 'string', pattern: '^\\d{4}-\\d{2}$' }),
  /** Mese in cui si inizia a vendere. */
  salesStartMonth: optionalNumber(3),
  /** Aumento annuo di prezzi e costi (%). */
  priceInflation: optionalNumber(2),
  costInflation: optionalNumber(2),
  /** Commissioni sulle vendite (%). */
  salesCommission: optionalNumber(0),
  /** Giorni per incassare dai clienti e pagare i fornitori. */
  collectionDays: optionalNumber(0),
  paymentDays: optionalNumber(0),
  initialStock: optionalNumber(0),
  taxRegime: choice(values(TAX_REGIMES), 'corporate'),
  ires: optionalNumber(24),
  irap: optionalNumber(3.9),
  flatTaxRate: optionalNumber(30),
  /** Mese dell'anno in cui si paga il saldo delle imposte. */
  taxBalanceMonth: optionalNumber(6),
  /** Acconti delle imposte (%). */
  taxAdvance: optionalNumber(100),
  vatRegime: anything()
    .transform((v) => (v === undefined ? 'quarterly' : choice(values(VAT_REGIMES), '').parse(v)))
    .meta({ type: 'string', enum: values(VAT_REGIMES) }),
  stockVat: optionalNumber(22),
  /** Capitale proprio e finanziamento (€). */
  equity: optionalNumber(),
  loan: optionalNumber(),
  /** Prestito: tasso annuo (%), durata in mesi, mesi iniziali di soli interessi. */
  interestRate: optionalNumber(),
  loanMonths: optionalNumber(60),
  interestOnlyMonths: optionalNumber(0),
  /** Peso delle vendite per mese dell'anno; 100 è un mese normale. */
  seasonality: anything()
    .transform((v): number[] =>
      Array.from({ length: 12 }, (_, i) => optionalNumber().parse(Array.isArray(v) ? v[i] : null) ?? 100),
    )
    .meta({ type: 'array', items: { type: 'number' }, minItems: 12, maxItems: 12 }),
});

const adjustments = (defaults: Record<LeverKey, number>) =>
  object({
    price: optionalNumber(defaults.price),
    volume: optionalNumber(defaults.volume),
    growth: optionalNumber(defaults.growth),
    variableCosts: optionalNumber(defaults.variableCosts),
    fixedCosts: optionalNumber(defaults.fixedCosts),
    investments: optionalNumber(defaults.investments),
    delay: optionalNumber(defaults.delay),
    collectionDays: optionalNumber(defaults.collectionDays),
  });

const gateDecision = { decision: choice(values(GATE_DECISIONS), 'undecided'), reason: text() };

export const planSchema = object({
  id: anything()
    .transform((v) => (/^[\w-]{1,60}$/.test(String(v ?? '')) ? String(v) : newId()))
    .meta({ type: 'string', pattern: '^[\\w-]{1,60}$' }),
  /** Ultima modifica, in millisecondi; zero se il piano non è mai stato modificato. */
  updatedAt: anything()
    .transform((v) => Number(v) || 0)
    .meta({ type: 'number' }),
  isExample: anything().transform(Boolean).meta({ type: 'boolean' }),
  businessType: choice(Object.keys(BUSINESS_TYPES) as BusinessType[], 'other'),
  idea: object({
    name: text(),
    summary: text(),
    offering: choice(values(OFFERING_OPTIONS), ''),
    problem: text(),
    targetCustomer: text(),
    solution: text(),
    differentiation: text(),
    revenueModel: text(),
    request: text(),
  }),
  /** Obiettivi e limiti della persona. */
  goals: object({
    monthlyIncome: optionalNumber(),
    weeklyHours: optionalNumber(),
    maxLoss: optionalNumber(),
  }),
  /** Percorso per chi parte con poco. */
  bootstrap: bootstrapSchema,
  /** Mercato e prova della domanda. */
  market: object({
    potentialCustomers: optionalNumber(),
    purchasesPerMonth: optionalNumber(),
    competitorPrice: optionalNumber(),
    interviews: optionalNumber(),
    demandTest: text(),
    proceedThreshold: optionalNumber(),
    stopThreshold: optionalNumber(),
    testCost: optionalNumber(),
    testDueDate: date(),
    testUnlocks: text(),
    testResult: optionalNumber(),
    payingCustomers: optionalNumber(),
    findings: text(),
  }),
  competitors: items('competitors'),
  assets: items('assets'),
  opportunities: items('opportunities'),
  risks: items('risks'),
  decisions: items('decisions'),
  hypotheses: items('hypotheses'),
  objections: items('objections'),
  /** Le tre verifiche per proseguire: scelta, motivo e, per l'ultima, numero di lettori. */
  gates: object({
    demand: object(gateDecision),
    finances: object(gateDecision),
    objections: object({ ...gateDecision, readers: optionalNumber() }),
  }),
  /** Percorsi dei campi compilati dall'IA e non ancora verificati. */
  aiFields: anything()
    .transform(
      (v): Record<string, true> =>
        Object.fromEntries(
          Object.keys(v && typeof v === 'object' ? v : {})
            .filter(proposableField)
            .map((k) => [k, true] as const),
        ),
    )
    .meta({ type: 'object', additionalProperties: { const: true } }),
  chat: z
    .preprocess((v) => (Array.isArray(v) ? v.slice(-MAX_MESSAGES) : []), z.array(messageSchema))
    .meta({ maxItems: MAX_MESSAGES }),
  economics: economicsSchema,
  scenarios: object({
    worst: adjustments({
      price: -5,
      volume: -20,
      growth: -30,
      variableCosts: 10,
      fixedCosts: 8,
      investments: 15,
      delay: 2,
      collectionDays: 15,
    }),
    best: adjustments({
      price: 3,
      volume: 15,
      growth: 20,
      variableCosts: -4,
      fixedCosts: -3,
      investments: -5,
      delay: 0,
      collectionDays: 0,
    }),
    /** Cassa sotto la quale ci si ferma. */
    stopCash: optionalNumber(),
    contingencyPlan: text(),
  }),
});

export type Plan = z.output<typeof planSchema>;
export type Economics = Plan['economics'];
export type ChatMessage = Plan['chat'][number];

/** Rende sicuro qualunque piano caricato da file o archivio. */
export const parsePlan = (data: unknown): Plan => planSchema.parse(data);
export const newPlan = (): Plan => parsePlan({});

/** Elenco di una sezione, che stia nel piano o nella sua parte economica. */
export const itemsOf = <S extends Section>(plan: Plan, section: S): Item<S>[] =>
  (isEconomic(section)
    ? plan.economics[section as EconomicSection]
    : plan[section as GeneralSection]) as unknown as Item<S>[];
export const sectionPath = (section: Section) => (isEconomic(section) ? `economics.${section}` : section);
/** Le voci con un nome: quelle vuote non contano. */
export const named = <V extends { name: string }>(list: readonly V[]) => list.filter((v) => v.name.trim());
/** Impatto per probabilità, da 1 a 25. */
export const priority = (v: { impact: string; probability: string }) =>
  Number(v.impact) * Number(v.probability);

export const readPath = (plan: Plan, path: string): unknown =>
  path.split('.').reduce<unknown>((x, k) => (x as Record<string, unknown> | undefined)?.[k], plan);
export const writePath = (plan: Plan, path: string, value: unknown) => {
  const keys = path.split('.');
  const last = keys.pop() as string;
  const container = (keys.length ? readPath(plan, keys.join('.')) : plan) as Record<string, unknown>;
  container[last] = value;
};
