/* Campi del piano: leggono il valore dal piano aperto e lo riscrivono a ogni modifica. */
import {
  type ChangeEvent,
  type ComponentProps,
  type ReactNode,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { readPath, writePath } from '../../shared/schema/plan.ts';
import type { Field, Option } from '../../shared/schema/sections.ts';
import { readNumber, writeNumber } from '../../shared/typedNumber.ts';
import { useApp } from '../useApp.tsx';
import { InfoTip } from './infoTip.tsx';

/** Dove si legge e si scrive un valore. */
export interface Binding {
  id: string;
  value: unknown;
  write: (value: string | number | null) => void;
  aiProposed?: boolean;
  required?: boolean;
}
interface Appearance {
  label: string;
  help?: string;
  /** Spiegazione estesa, dietro l'icona «info». */
  info?: string | undefined;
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

const Labelled = ({
  binding,
  label,
  help,
  info,
  className,
  children,
}: BoundField & { children: ReactNode }) => {
  const field = (
    <label className={info ? undefined : className} htmlFor={binding.id}>
      {label}
      {binding.aiProposed && <AiMark />}
      {help && <small>{help}</small>}
      {children}
    </label>
  );
  if (!info) return field;
  // L'icona sta fuori dall'etichetta: dentro, entrerebbe nel nome letto per il campo.
  return (
    <div className={`with-info ${className ?? ''}`}>
      {field}
      <InfoTip id={`${binding.id}-info`} label={label} text={info} />
    </div>
  );
};

type Change = ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>;
/** Valore e scrittura di un controllo di testo. */
const control = ({ id, value, write, required }: Binding) => ({
  id,
  required,
  value: value == null ? '' : String(value),
  onChange: (e: Change) => write(e.target.value),
});

/** Testo in corso di scrittura, e il valore del piano a cui corrisponde. */
interface Draft {
  text: string;
  value: number | null;
  left: boolean;
}

/*
 * Campo di testo, non «number»: lì la lingua del browser decide che cosa vuol dire la virgola.
 * Finché corrisponde al piano resta il testo scritto; se il valore cambia da fuori compare quello nuovo.
 */
export const NumberInput = ({ binding, hiddenLabel }: { binding: Binding; hiddenLabel?: string }) => {
  const [draft, setDraft] = useState<Draft | null>(null);
  const value = typeof binding.value === 'number' ? binding.value : null;
  const current = draft && draft.value === value ? draft : null;
  const wrong = !!current?.left && readNumber(current.text) === undefined;
  const errorId = `${binding.id}-error`;
  return (
    <>
      <input
        id={binding.id}
        value={current ? current.text : value === null ? '' : writeNumber(value)}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        aria-label={hiddenLabel}
        aria-invalid={wrong || undefined}
        aria-describedby={wrong ? errorId : undefined}
        onChange={(e) => {
          const text = e.target.value;
          const read = readNumber(text);
          // Un testo che non è un numero non cancella il valore di prima.
          setDraft({ text, value: read === undefined ? value : read, left: false });
          if (read !== undefined) binding.write(read);
        }}
        onBlur={() => {
          if (!current) return;
          setDraft(readNumber(current.text) === undefined ? { ...current, left: true } : null);
        }}
      />
      {wrong && (
        <small className="field-error" id={errorId}>
          Non è un numero: resta il valore di prima.
        </small>
      )}
    </>
  );
};

const BoundText = (field: BoundField) => (
  <Labelled {...field}>
    <input {...control(field.binding)} autoComplete="off" />
  </Labelled>
);
/** Area di testo alta quanto il contenuto, anche nei browser senza `field-sizing`. */
const AutoTextArea = (props: ComponentProps<'textarea'>) => {
  const area = useRef<HTMLTextAreaElement>(null);
  const { value } = props;
  // biome-ignore lint/correctness/useExhaustiveDependencies: l'altezza dipende dal testo
  useLayoutEffect(() => {
    const element = area.current;
    if (!element || CSS.supports('field-sizing', 'content')) return;
    const adapt = () => {
      element.style.height = 'auto';
      element.style.height = `${element.scrollHeight + element.offsetHeight - element.clientHeight}px`;
    };
    adapt();
    // Anche quando cambia la larghezza, o si apre la voce che la contiene.
    let width = element.offsetWidth;
    const observer = new ResizeObserver(() => {
      if (element.offsetWidth === width) return;
      width = element.offsetWidth;
      adapt();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [value]);
  return <textarea {...props} ref={area} />;
};
const BoundTextArea = (field: BoundField) => (
  <Labelled {...field}>
    <AutoTextArea {...control(field.binding)} />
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
export const SchemaField = ({
  field,
  ...rest
}: {
  field: Field;
  binding: Binding;
  className: string;
  info?: string | undefined;
}) => {
  const props = { ...rest, label: field.label };
  switch (field.type) {
    case 'number':
      return <BoundNumber {...props} />;
    case 'date':
      return <BoundDate {...props} />;
    case 'choice':
      return <BoundChoice {...props} options={field.options} />;
    case 'longText':
      return <BoundTextArea {...props} />;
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
