/*
 * Inserisce nel piano una proposta accettata. L'annullamento riporta indietro solo ciò che la proposta
 * ha cambiato, e solo se nel frattempo la persona non l'ha riscritto.
 */
import { itemsOf, type Plan, readPath, writePath } from '../../shared/schema/plan.ts';
import type { FieldProposal, ItemProposal, Proposal } from '../../shared/schema/proposals.ts';
import { type Item, parseItem } from '../../shared/schema/sections.ts';

type Undo = () => void;
type Row = Record<string, unknown>;

const markAi = (object: Row, key: string, marked: boolean) => {
  if (marked) object[key] = true;
  else delete object[key];
};

const applyField = (plan: Plan, { reference, item }: FieldProposal): Undo => {
  const before = readPath(plan, reference);
  const alreadyMarked = !!plan.aiFields[reference];
  writePath(plan, reference, item.value);
  plan.aiFields[reference] = true;
  return () => {
    if (readPath(plan, reference) !== item.value) return;
    writePath(plan, reference, before);
    markAi(plan.aiFields, reference, alreadyMarked);
  };
};

/** Registro e critiche hanno già la loro etichetta; le altre voci restano segnate finché non si verificano. */
const needsAiMark = ({ section }: ItemProposal) => section !== 'hypotheses' && section !== 'objections';

const addItem = (plan: Plan, proposal: ItemProposal): Undo => {
  const list = itemsOf(plan, proposal.section) as Item[];
  const emptyIndex = list.findIndex((x) => !x.name.trim());
  const [empty] = emptyIndex >= 0 ? list.splice(emptyIndex, 1) : [];
  const created = parseItem(proposal.section, { ...proposal.item, ai: needsAiMark(proposal) }) as Item;
  list.push(created);
  return () => {
    // L'elenco può essere stato sostituito: si cerca di nuovo.
    const current = itemsOf(plan, proposal.section) as Item[];
    const index = current.indexOf(created);
    if (index < 0) return;
    current.splice(index, 1);
    if (empty) current.splice(emptyIndex, 0, empty);
  };
};

const updateItem = (plan: Plan, proposal: ItemProposal): Undo | null => {
  const name = proposal.reference.trim().toLowerCase();
  const item = (itemsOf(plan, proposal.section) as Item[]).find((x) => x.name.trim().toLowerCase() === name);
  if (!item) return null;
  const row = item as unknown as Row;
  const before = { ...row };
  Object.assign(row, parseItem(proposal.section, { ...row, ...proposal.item }));
  if (needsAiMark(proposal)) row.ai = true;
  const after = { ...row };
  return () => {
    for (const key of Object.keys(proposal.item)) if (row[key] === after[key]) row[key] = before[key];
    markAi(row, 'ai', !!before.ai);
  };
};

/** Ritorna la funzione per annullare, oppure null se la voce da aggiornare non esiste più. */
export const applyProposal = (plan: Plan, proposal: Proposal): Undo | null => {
  if (proposal.section === 'field') return applyField(plan, proposal);
  return proposal.action === 'add' ? addItem(plan, proposal) : updateItem(plan, proposal);
};
