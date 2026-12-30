/* Pezzi di interfaccia usati in più passi. */
import type { ReactNode } from 'react';
import type { Criterion } from '../../shared/domain/gates.ts';
import type { RuleOutcome } from '../../shared/domain/rules/index.ts';
import { euro } from '../../shared/formatting.ts';
import { ACTIONS } from '../advisor/actions.ts';
import { useApp } from '../useApp.tsx';
import { InlineInfo } from './infoTip.tsx';

export const Amount = ({ value }: { value: number }) => (
  <span className={value < -0.5 ? 'neg' : ''}>{euro(value)}</span>
);

export const NoNumbers = () => (
  <p className="lead">Compila prezzo e volumi nel piano economico per vedere i risultati.</p>
);

interface Figure {
  label: string;
  value: ReactNode;
  info?: string;
}
export const Figures = ({ items }: { items: readonly Figure[] }) => (
  <div className="figs">
    {items.map(({ label, value, info }) => (
      <div key={label}>
        {label}
        {info && <InlineInfo label={label} text={info} />}
        <strong>{value}</strong>
      </div>
    ))}
  </div>
);

export const IssueList = ({ issues }: { issues: readonly RuleOutcome[] }) =>
  issues.map(({ id, severity, title, advice }) => {
    const critical = severity === 'critical';
    return (
      <li key={id}>
        <span className={`sev ${critical ? 'g' : ''}`}>{critical ? 'Critico' : 'Da chiarire'}</span>
        <b>{title}</b>
        {advice}
      </li>
    );
  });

export const Criteria = ({ list }: { list: readonly Criterion[] }) => (
  <ul className="criteria">
    {list.map(({ passed, text }) => (
      <li key={text} className={passed ? 'yes' : ''}>
        <b>{passed ? 'Sì' : 'No'}</b>
        <span>{text}</span>
      </li>
    ))}
  </ul>
);

/** Domande pronte per il consulente, diverse per ogni passo. */
export const ActionButtons = () => {
  const { store, conversation, advisorSettings } = useApp();
  return ACTIONS[store.step].map((action) => {
    const limited = action.web && !advisorSettings.provider?.canSearchWeb;
    return (
      <button key={action.label} type="button" className="btn" onClick={() => conversation.run(action)}>
        {action.label}
        {limited ? ' (senza ricerca web: fonti da controllare a mano)' : ''}
      </button>
    );
  });
};

/** Titolo del passo, spiegazione e domande pronte per il consulente. */
export const StepHeader = ({ title, children }: { title: string; children: ReactNode }) => (
  <>
    <h2>{title}</h2>
    <p className="lead">{children}</p>
    {useApp().conversation.active && (
      // biome-ignore lint/a11y/useSemanticElements: un fieldset è per i campi di un modulo
      <div className="chips guided" role="group" aria-label="Azioni del consulente IA">
        <ActionButtons />
      </div>
    )}
  </>
);

/** Il browser non concede un archivio. */
export const NOT_KEPT =
  'Questo browser non permette di conservare i dati: scarica una copia prima di chiudere, o perdi ciò che hai scritto.';
export const SAVE_FAILED =
  'Salvataggio non riuscito: forse lo spazio del browser è finito. Scarica una copia per sicurezza, intanto riprovo.';
