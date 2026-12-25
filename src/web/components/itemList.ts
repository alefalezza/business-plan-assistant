/* Elenco di voci del piano: ognuna si apre per modificarla, chiusa mostra una riga di sintesi. */
import { html, nothing } from 'lit-html';
import { live } from 'lit-html/directives/live.js';
import { repeat } from 'lit-html/directives/repeat.js';
import { euro, formatDecimal, toNumber } from '../../shared/formatting.ts';
import { itemsOf, MAX_ITEMS, priority, sectionPath } from '../../shared/schema/plan.ts';
import {
  BASIS_NAMES,
  fieldsOf,
  type Item,
  isEconomic,
  labelOf,
  newItem,
  SECTIONS,
  type Section,
} from '../../shared/schema/sections.ts';
import type { App } from '../app.ts';
import { confirmItem } from '../planActions.ts';
import { aiMark, type Binding, fieldFromSchema, fieldId } from './fields.ts';
import { FIELD_WIDTHS } from './fieldWidths.ts';

/** Voci aperte o chiuse dalla persona; le altre sono aperte solo se non hanno ancora un nome. */
const expanded = new WeakMap<object, boolean>();

const SUMMARIES: { [S in Section]: (item: Item<S>) => string } = {
  competitors: (x) => labelOf('competitors', 'type', x.type),
  assets: (x) =>
    `${labelOf('assets', 'category', x.category)}, ${labelOf('assets', 'status', x.status).toLowerCase()}`,
  opportunities: (x) => `priorità ${priority(x)}`,
  risks: (x) => `peso ${priority(x)}${x.mitigation.trim() ? '' : ', senza contromisura'}`,
  decisions: (x) => labelOf('decisions', 'status', x.status),
  hypotheses: (x) =>
    `${BASIS_NAMES[x.basis].toLowerCase()}, ${labelOf('hypotheses', 'outcome', x.outcome).toLowerCase()}`,
  objections: (x) => (x.answer.trim() ? `risposta: ${BASIS_NAMES[x.basis].toLowerCase()}` : 'senza risposta'),
  makeOrBuy: (x) => labelOf('makeOrBuy', 'choice', x.choice),
  revenueLines: (x) => (toNumber(x.price) ? `${formatDecimal(toNumber(x.price))} €` : 'prezzo mancante'),
  fixedCosts: (x) => `${euro(toNumber(x.amount))} al mese`,
  staff: (x) => `${euro(toNumber(x.grossSalary))} lordi l’anno`,
  investments: (x) => `${euro(toNumber(x.amount))}, mese ${toNumber(x.month)}`,
};

const bindItem = <S extends Section>({ store }: App, item: Item<S>, key: string, path: string): Binding => {
  const { plan } = store;
  const row = item as Record<string, unknown>;
  return {
    id: fieldId(`${path}.${key}`),
    value: row[key],
    write: (value) =>
      store.update(plan, () => {
        row[key] = value;
      }),
  };
};

const remove = <S extends Section>({ store, toasts }: App, section: S, item: Item<S>) => {
  const { plan } = store;
  const index = itemsOf(plan, section).indexOf(item);
  store.update(plan, () => itemsOf(plan, section).splice(index, 1));
  toasts.show('Voce eliminata.', () =>
    store.update(plan, () => itemsOf(plan, section).splice(index, 0, item)),
  );
};

const add = ({ store }: App, section: Section) => {
  const { plan } = store;
  const item = newItem(section);
  expanded.set(item, true);
  store.update(plan, () => itemsOf(plan, section).push(item));
  const name = document.getElementById(
    fieldId(`${sectionPath(section)}.${itemsOf(plan, section).length - 1}.name`),
  );
  name?.focus();
  name?.scrollIntoView({ block: 'center' });
};

const itemView = <S extends Section>(app: App, section: S, item: Item<S>, index: number) => {
  const path = `${sectionPath(section)}.${index}`;
  const widths: Record<string, string> = FIELD_WIDTHS[section];
  return html`<details
    class="entry"
    .open=${live(expanded.get(item) ?? !item.name)}
    @toggle=${(e: Event) => expanded.set(item, (e.currentTarget as HTMLDetailsElement).open)}
  >
    <summary>
      <b>${item.name || 'Senza nome'}</b><span>${SUMMARIES[section](item)}</span>${item.ai ? aiMark : nothing}
    </summary>
    <div class="item">
      ${fieldsOf(section).map(([key, field]) =>
        fieldFromSchema(bindItem(app, item, key, path), field, widths[key] ?? 's6'),
      )}
      <div class="actions">
        ${
          item.ai
            ? html`<button class="btn" @click=${() => confirmItem(app, item)}>Ho verificato</button>`
            : nothing
        }
        ${
          app.conversation.active && !isEconomic(section)
            ? html`<button class="btn" @click=${() => app.conversation.deepDive(section, item.name)}>
                Approfondisci con l’IA
              </button>`
            : nothing
        }
        <button class="btn del" @click=${() => remove(app, section, item)}>Elimina</button>
      </div>
    </div>
  </details>`;
};

export const list = (app: App, section: Section) => {
  const items = itemsOf(app.store.plan, section);
  return html`<div class="entries">
      ${
        items.length
          ? repeat(
              items,
              (item) => item,
              (item, i) => itemView(app, section, item, i),
            )
          : html`<p class="lead">Ancora vuoto.</p>`
      }
    </div>
    <button
      class="btn pri"
      ?disabled=${items.length >= MAX_ITEMS}
      @click=${() => add(app, section)}
    >
      Aggiungi ${SECTIONS[section].name}
    </button>`;
};
