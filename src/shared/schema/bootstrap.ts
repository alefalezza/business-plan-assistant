/* Percorso per chi parte con poco: avvio graduale, riserve, modi per spendere meno e adempimenti. */
import type { z } from 'zod';
import { options } from './sections.ts';
import { choice, object, optionalNumber } from './values.ts';

export const BOOTSTRAP_CHOICES = options(['', 'Da scegliere'], ['yes', 'Sì'], ['no', 'No']);
export const CURRENT_WORK_OPTIONS = options(
  ['', 'Da scegliere'],
  ['employee', 'Dipendente nel privato'],
  ['publicEmployee', 'Dipendente pubblico'],
  ['selfEmployed', 'Lavoro in proprio'],
  ['none', 'Non ho un lavoro da lasciare'],
);
export const TRANSITION_OPTIONS = options(
  ['', 'Da scegliere'],
  ['keep', 'Per ora lo tengo'],
  ['partTime', 'Riduco l’orario'],
  ['quit', 'Lo lascio subito'],
);
export const LEGAL_FORM_OPTIONS = options(
  ['', 'Da scegliere'],
  ['individual', 'Ditta individuale'],
  ['freelance', 'Professionista senza impresa'],
  ['partnership', 'Società di persone (SNC, SAS)'],
  ['srls', 'SRLS'],
  ['srl', 'SRL'],
  ['other', 'Altra forma'],
);
export const SAVING_OPTIONS = options(['', 'Da valutare'], ['use', 'La uso'], ['skip', 'Non fa per me']);
export const FORMALITY_OPTIONS = options(['todo', 'Da fare'], ['done', 'Fatto'], ['notNeeded', 'Non serve']);

/** Nell'ordine in cui vengono mostrati. Gli identificativi fanno parte del formato salvato. */
export const SAVING_TECHNIQUES = [
  'fastCollections',
  'supplierCredit',
  'flexibleStaff',
  'noPremises',
  'contractProduction',
  'barter',
  'wordOfMouth',
] as const;
export type SavingTechnique = (typeof SAVING_TECHNIQUES)[number];
/** Nell'ordine in cui conviene farli: prima di aprire vanno letti gli incentivi. */
export const FORMALITIES = ['incentives', 'employer', 'requirements', 'accountant', 'registration'] as const;
export type Formality = (typeof FORMALITIES)[number];

const values = <V extends string>(list: readonly { value: V }[]) => list.map((o) => o.value);
/** Una scelta per ogni chiave. */
const choices = <K extends string, V extends string>(
  keys: readonly K[],
  list: readonly { value: V }[],
  fallback: V,
) =>
  object(
    Object.fromEntries(keys.map((key) => [key, choice(values(list), fallback)])) as Record<
      K,
      ReturnType<typeof choice<V>>
    >,
  );

export const bootstrapSchema = object({
  /** Il percorso si vede solo se la persona sceglie sì. */
  enabled: choice(values(BOOTSTRAP_CHOICES), ''),
  currentWork: choice(values(CURRENT_WORK_OPTIONS), ''),
  transition: choice(values(TRANSITION_OPTIONS), ''),
  /** Ricavi mensili a cui passare al tempo pieno (€). */
  fullTimeRevenue: optionalNumber(),
  /** Bilancio di casa (€): spese ed entrate mensili, risparmi fuori dall'impresa. */
  livingCosts: optionalNumber(),
  otherIncome: optionalNumber(),
  personalSavings: optionalNumber(),
  /** Cassa dell'impresa da non usare per le spese previste (€). */
  cashReserve: optionalNumber(),
  savings: choices(SAVING_TECHNIQUES, SAVING_OPTIONS, ''),
  legalForm: choice(values(LEGAL_FORM_OPTIONS), ''),
  formalities: choices(FORMALITIES, FORMALITY_OPTIONS, 'todo'),
});
export type Bootstrap = z.output<typeof bootstrapSchema>;
