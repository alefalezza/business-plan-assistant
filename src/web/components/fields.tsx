/* Campi del piano: leggono il valore dal piano aperto e lo riscrivono a ogni modifica. */
import type { ChangeEvent, ReactNode } from 'react';
import { readPath, writePath } from '../../shared/schema/plan.ts';
import type { Field, Option } from '../../shared/schema/sections.ts';
import { numberOrNull } from '../../shared/schema/values.ts';
import { useApp } from '../useApp.tsx';

/** Dove si legge e si scrive un valore. */
export interface Binding {
  id: string;
  value: unknown;
  write: (value: string | number | null) => void;
  aiProposed?: boolean;
}
interface Appearance {
  label: string;
  help?: string;
  className?: string;
}
type BoundField = Appearance & { binding: Binding };
/** Campo legato a un percorso del piano aperto. */
type PlanField = Appearance & { path: string };

export const fieldId = (path: string) => `f-${path.replaceAll('.', '-')}`;
export const AiMark = () => <em className="ai">proposta IA, da verificare</em>;

export const usePath = (path: string): Binding => {
  const { store } = useApp();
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

const Labelled = ({ binding, label, help, className, children }: BoundField & { children: ReactNode }) => (
  <label className={className} htmlFor={binding.id}>
    {label}
    {binding.aiProposed && <AiMark />}
    {help && <small>{help}</small>}
    {children}
  </label>
);

type Change = ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>;
/** Valore e scrittura di un controllo di testo. */
const control = ({ id, value, write }: Binding) => ({
  id,
  value: value == null ? '' : String(value),
  onChange: (e: Change) => write(e.target.value),
});

/** Il valore resta un numero: così React non riscrive il campo mentre si digita "3.50", "1," o "-". */
export const NumberInput = ({ binding, hiddenLabel }: { binding: Binding; hiddenLabel?: string }) => (
  <input
    id={binding.id}
    value={typeof binding.value === 'number' ? binding.value : ''}
    type="number"
    step="any"
    inputMode="decimal"
    aria-label={hiddenLabel}
    onChange={(e) => binding.write(numberOrNull(e.target.value))}
  />
);

const BoundText = (field: BoundField) => (
  <Labelled {...field}>
    <input {...control(field.binding)} autoComplete="off" />
  </Labelled>
);
const BoundTextArea = ({ short = false, ...field }: BoundField & { short?: boolean }) => (
  <Labelled {...field}>
    <textarea {...control(field.binding)} className={short ? 'short' : ''} />
  </Labelled>
);
const BoundNumber = (field: BoundField) => (
  <Labelled {...field}>
    <NumberInput binding={field.binding} />
  </Labelled>
);
const BoundDate = ({ type = 'date', ...field }: BoundField & { type?: 'date' | 'month' }) => (
  <Labelled {...field}>
    <input {...control(field.binding)} type={type} />
  </Labelled>
);
const BoundChoice = ({ options, ...field }: BoundField & { options: readonly Option[] }) => (
  <Labelled {...field}>
    <select {...control(field.binding)}>
      {options.map(({ value, label }) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  </Labelled>
);

/** Il controllo giusto per un campo descritto nello schema delle sezioni. */
export const SchemaField = ({ field, ...rest }: { field: Field; binding: Binding; className: string }) => {
  const props = { ...rest, label: field.label };
  switch (field.type) {
    case 'number':
      return <BoundNumber {...props} />;
    case 'date':
      return <BoundDate {...props} />;
    case 'choice':
      return <BoundChoice {...props} options={field.options} />;
    case 'longText':
      return <BoundTextArea {...props} short />;
    case 'text':
      return <BoundText {...props} />;
  }
};

export const TextField = ({ path, ...field }: PlanField) => <BoundText {...field} binding={usePath(path)} />;
export const TextAreaField = ({ path, ...field }: PlanField) => (
  <BoundTextArea className="full" {...field} binding={usePath(path)} />
);
export const NumberField = ({ path, ...field }: PlanField) => (
  <BoundNumber {...field} binding={usePath(path)} />
);
export const DateField = ({ path, ...field }: PlanField) => <BoundDate {...field} binding={usePath(path)} />;
export const MonthField = ({ path, ...field }: PlanField) => (
  <BoundDate {...field} type="month" binding={usePath(path)} />
);
export const SelectField = ({ path, ...field }: PlanField & { options: readonly Option[] }) => (
  <BoundChoice {...field} binding={usePath(path)} />
);
