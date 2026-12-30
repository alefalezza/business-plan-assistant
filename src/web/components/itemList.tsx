/* Elenco di voci del piano: ognuna si apre per modificarla, chiusa mostra una riga di sintesi. */
import { useState } from 'react';
import { flushSync } from 'react-dom';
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
import { confirmItem } from '../planActions.ts';
import { useApp } from '../useApp.tsx';
import { AiMark, type Binding, fieldId, SchemaField } from './fields.tsx';
import { FIELD_WIDTHS } from './fieldWidths.ts';
import { keyOf } from './keyOf.ts';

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

interface Guide {
  /** Spiegazioni dei campi, dietro l'icona «info». */
  help?: Readonly<Record<string, string>>;
  /** Campi da tenere dietro «Altri dettagli». */
  optional?: readonly string[] | undefined;
}

const ItemView = <S extends Section>({
  section,
  item,
  index,
  help = {},
  optional = [],
}: Guide & {
  section: S;
  item: Item<S>;
  index: number;
}) => {
  const app = useApp();
  const { store, toasts, conversation } = app;
  const { plan } = store;
  const [open, setOpen] = useState(() => expanded.get(item) ?? !item.name);
  const row = item as Record<string, unknown>;
  const widths: Record<string, string> = FIELD_WIDTHS[section];

  const bind = (key: string): Binding => ({
    id: fieldId(`${sectionPath(section)}.${index}.${key}`),
    value: row[key],
    write: (value) =>
      store.update(plan, () => {
        row[key] = value;
      }),
  });
  const fields = fieldsOf(section);
  const show = ([key, field]: (typeof fields)[number]) => (
    <SchemaField
      key={key}
      field={field}
      binding={bind(key)}
      className={widths[key] ?? 's6'}
      info={help[key]}
    />
  );
  const remove = () => {
    store.update(plan, () => itemsOf(plan, section).splice(index, 1));
    toasts.show('Voce eliminata.', () =>
      store.update(plan, () => itemsOf(plan, section).splice(index, 0, item)),
    );
  };

  return (
    <details
      className="entry"
      open={open}
      onToggle={(e) => {
        expanded.set(item, e.currentTarget.open);
        setOpen(e.currentTarget.open);
      }}
    >
      <summary>
        <b>{item.name || 'Senza nome'}</b>
        <span>{SUMMARIES[section](item)}</span>
        {item.ai && <AiMark />}
      </summary>
      <div className="item">
        {fields.filter(([key]) => !optional.includes(key)).map(show)}
        {optional.length > 0 && (
          // Una proposta dell'IA va controllata per intero: lì non si nasconde nulla.
          <details className="more s6" open={!!item.ai}>
            <summary>Altri dettagli, già impostati o facoltativi</summary>
            <div className="item">{fields.filter(([key]) => optional.includes(key)).map(show)}</div>
          </details>
        )}
        <div className="actions">
          {item.ai && (
            <button type="button" className="btn" onClick={() => confirmItem(app, item)}>
              Ho verificato
            </button>
          )}
          {conversation.active && !isEconomic(section) && (
            <button type="button" className="btn" onClick={() => conversation.deepDive(section, item.name)}>
              Approfondisci con l’IA
            </button>
          )}
          <button type="button" className="btn del" onClick={remove}>
            Elimina
          </button>
        </div>
      </div>
    </details>
  );
};

export const ItemList = ({ section, ...guide }: Guide & { section: Section }) => {
  const { store } = useApp();
  const { plan } = store;
  const items = itemsOf(plan, section);
  const add = () => {
    const item = newItem(section);
    expanded.set(item, true);
    // La voce deve essere nella pagina prima di portarvi il fuoco.
    flushSync(() => store.update(plan, () => itemsOf(plan, section).push(item)));
    const name = document.getElementById(
      fieldId(`${sectionPath(section)}.${itemsOf(plan, section).length - 1}.name`),
    );
    name?.focus();
    name?.scrollIntoView({ block: 'center' });
  };
  return (
    <>
      <div className="entries">
        {items.length ? (
          items.map((item, i) => (
            <ItemView key={keyOf(item)} section={section} item={item} index={i} {...guide} />
          ))
        ) : (
          <p className="lead">Ancora vuoto.</p>
        )}
      </div>
      <button type="button" className="btn pri" disabled={items.length >= MAX_ITEMS} onClick={add}>
        Aggiungi {SECTIONS[section].name}
      </button>
    </>
  );
};
