/* Proposte del consulente IA: controllate quando arrivano e quando si rilegge un piano salvato o importato. */
import { z } from 'zod';
import { proposableField } from './proposableFields.ts';
import { type Field, fieldsOf, isSection, type Section } from './sections.ts';
import { anything, dateOrEmpty, numberOrNull } from './values.ts';

type ProposedValue = string | number;
interface BaseProposal {
  reference: string;
  reason: string;
  /** Risposta della persona; assente finché non decide. */
  status?: 'accepted' | 'rejected';
}
export interface FieldProposal extends BaseProposal {
  section: 'field';
  action: 'update';
  item: { value: ProposedValue };
}
export interface ItemProposal extends BaseProposal {
  section: Section;
  action: 'add' | 'update';
  item: Record<string, ProposedValue>;
}
export type Proposal = FieldProposal | ItemProposal;

/** Legge un numero scritto all'italiana o all'inglese, con o senza simboli. */
const parseNumber = (v: unknown) => {
  if (typeof v === 'number') return numberOrNull(v);
  const t = String(v).replace(/[€%\s]/g, '');
  return numberOrNull(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t);
};

const parseValue = (field: Field, v: unknown): ProposedValue | null => {
  if (field.type === 'number') return parseNumber(v);
  if (field.type === 'date') return dateOrEmpty(String(v)) || null;
  if (field.type === 'choice') return field.options.some((o) => o.value === v) ? String(v) : null;
  return String(v);
};

/** Ciò che arriva dall'IA resta un'ipotesi finché la persona non lo verifica. */
const asHypothesis = (section: Section, action: string, item: Record<string, ProposedValue>) => {
  if (section !== 'hypotheses' && section !== 'objections') return;
  delete item.basis;
  if (item.outcome === 'confirmed') delete item.outcome;
  const changesClaim = item.name || item.source || item.test || item.answer;
  if (Object.keys(item).length && (action === 'add' || changesClaim)) item.basis = 'hypothesis';
  if (section === 'objections' && action === 'add') item.raisedBy = 'ai';
};

const parse = (
  {
    action,
    section,
    reference,
    reason,
  }: { action?: unknown; section?: unknown; reference: string; reason: string },
  values: Record<string, unknown>,
): Proposal | null => {
  const base = { reference, reason };
  if (section === 'field') {
    const field = proposableField(reference);
    if (!field || !Object.hasOwn(values, 'value')) return null;
    const value = field.type === 'text' ? String(values.value) : parseNumber(values.value);
    return value === null ? null : { ...base, section, action: 'update', item: { value } };
  }
  if (!isSection(section) || (action !== 'add' && action !== 'update')) return null;
  const item: Record<string, ProposedValue> = {};
  for (const [key, field] of fieldsOf(section)) {
    if (!Object.hasOwn(values, key)) continue;
    const value = parseValue(field, values[key]);
    if (value !== null) item[key] = value;
  }
  asHypothesis(section, action, item);
  const complete =
    action === 'add' ? !!String(item.name ?? '').trim() : !!reference && Object.keys(item).length > 0;
  return complete ? { ...base, section, action, item } : null;
};

const asString = anything().transform((v) => String(v ?? ''));
const commonFields = { action: anything(), section: anything(), reference: asString, reason: asString };
const modelProposalSchema = z.object({
  ...commonFields,
  fields: z.array(z.unknown()).catch([]),
});
const pairSchema = z.object({ field: z.string(), value: z.unknown() });
const savedProposalSchema = z.object({
  ...commonFields,
  item: z.record(z.string(), z.unknown()),
  status: z.enum(['accepted', 'rejected']).optional().catch(undefined),
});

/** Proposta scritta dal modello, con i campi in coppie nome e valore; null se non è utilizzabile. */
export const parseModelProposal = (data: unknown): Proposal | null => {
  const outcome = modelProposalSchema.safeParse(data);
  if (!outcome.success) return null;
  const pairs = outcome.data.fields.flatMap((c) => pairSchema.safeParse(c).data ?? []);
  const firstPair = pairs[0];
  const values =
    outcome.data.section === 'field'
      ? firstPair && { value: firstPair.value }
      : Object.fromEntries(pairs.toReversed().map((c) => [c.field, c.value]));
  return parse(outcome.data, values ?? {});
};

/** Proposta riletta da una conversazione salvata o da un file; null se non è utilizzabile. */
export const parseSavedProposal = (data: unknown): Proposal | null => {
  const outcome = savedProposalSchema.safeParse(data);
  if (!outcome.success) return null;
  const proposal = parse(outcome.data, outcome.data.item);
  if (proposal && outcome.data.status) proposal.status = outcome.data.status;
  return proposal;
};
