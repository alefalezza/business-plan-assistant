/* Campi del piano: leggono il valore dal piano aperto e lo riscrivono a ogni modifica. */
import { html, nothing, type TemplateResult } from 'lit-html';
import { live } from 'lit-html/directives/live.js';
import { readPath, writePath } from '../../shared/schema/plan.ts';
import type { Field, Option } from '../../shared/schema/sections.ts';
import { numberOrNull } from '../../shared/schema/values.ts';
import type { App } from '../app.ts';
import { fieldValue } from './fieldValue.ts';

export interface Appearance {
  help?: string;
  className?: string;
}
/** Dove si legge e si scrive un valore. */
export interface Binding {
  id: string;
  value: unknown;
  write: (value: string | number | null) => void;
  aiProposed?: boolean;
}

export const fieldId = (path: string) => `f-${path.replaceAll('.', '-')}`;
export const aiMark = html`<em class="ai">proposta IA, da verificare</em>`;

export const bindPath = ({ store }: App, path: string): Binding => {
  const { plan } = store;
  return {
    id: fieldId(path),
    value: readPath(plan, path),
    aiProposed: !!plan.aiFields[path],
    write: (value) =>
      store.update(plan, () => {
        writePath(plan, path, value);
        delete plan.aiFields[path]; // valore riscritto a mano
      }),
  };
};

const labelled = (binding: Binding, label: string, appearance: Appearance, control: TemplateResult) =>
  html`<label class=${appearance.className ?? ''} for=${binding.id}
    >${label}${binding.aiProposed ? aiMark : nothing}${
      appearance.help ? html`<small>${appearance.help}</small>` : nothing
    }${control}</label
  >`;

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
const onText = (binding: Binding) => (e: Event) => binding.write((e.target as Control).value);
const onNumber = (binding: Binding) => (e: Event) => binding.write(numberOrNull((e.target as Control).value));

export const numberInput = (binding: Binding, hiddenLabel?: string) =>
  html`<input
    id=${binding.id}
    type="number"
    step="any"
    inputmode="decimal"
    aria-label=${hiddenLabel ?? nothing}
    ${fieldValue(binding.value)}
    @input=${onNumber(binding)}
  />`;

export const textField = (binding: Binding, label: string, appearance: Appearance = {}) =>
  labelled(
    binding,
    label,
    appearance,
    html`<input id=${binding.id} autocomplete="off" ${fieldValue(binding.value)} @input=${onText(binding)} />`,
  );
export const textAreaField = (binding: Binding, label: string, appearance: Appearance = {}, short = false) =>
  labelled(
    binding,
    label,
    { className: 'full', ...appearance },
    html`<textarea
      class=${short ? 'short' : ''}
      id=${binding.id}
      ${fieldValue(binding.value)}
      @input=${onText(binding)}
    ></textarea>`,
  );
export const numberField = (binding: Binding, label: string, appearance: Appearance = {}) =>
  labelled(binding, label, appearance, numberInput(binding));
export const dateField = (
  binding: Binding,
  label: string,
  appearance: Appearance = {},
  type: 'date' | 'month' = 'date',
) =>
  labelled(
    binding,
    label,
    appearance,
    html`<input id=${binding.id} type=${type} ${fieldValue(binding.value)} @input=${onText(binding)} />`,
  );
export const choiceField = (
  binding: Binding,
  label: string,
  options: readonly Option[],
  appearance: Appearance = {},
) =>
  labelled(
    binding,
    label,
    appearance,
    html`<select id=${binding.id} @change=${onText(binding)}>
      ${options.map(
        (o) =>
          html`<option value=${o.value} .selected=${live(o.value === binding.value)}>${o.label}</option>`,
      )}
    </select>`,
  );

/** Il controllo giusto per un campo descritto nello schema delle sezioni. */
export const fieldFromSchema = (binding: Binding, field: Field, className: string) => {
  const appearance = { className };
  switch (field.type) {
    case 'number':
      return numberField(binding, field.label, appearance);
    case 'date':
      return dateField(binding, field.label, appearance);
    case 'choice':
      return choiceField(binding, field.label, field.options, appearance);
    case 'longText':
      return textAreaField(binding, field.label, appearance, true);
    case 'text':
      return textField(binding, field.label, appearance);
  }
};

/** Campi legati a un percorso del piano aperto. */
export const planFields = (app: App) => {
  const bind = (path: string) => bindPath(app, path);
  return {
    textInput: (path: string, label: string, help?: string) =>
      textField(bind(path), label, { ...(help && { help }) }),
    textArea: (path: string, label: string, help: string) => textAreaField(bind(path), label, { help }),
    numberField: (path: string, label: string, help?: string, className?: string) =>
      numberField(bind(path), label, { ...(help && { help }), ...(className && { className }) }),
    dateField: (path: string, label: string) => dateField(bind(path), label),
    monthField: (path: string, label: string) => dateField(bind(path), label, {}, 'month'),
    select: (path: string, label: string, options: readonly Option[], className?: string) =>
      choiceField(bind(path), label, options, { ...(className && { className }) }),
  };
};
