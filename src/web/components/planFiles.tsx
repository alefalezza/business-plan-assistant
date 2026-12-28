/* Caricamento dei file di piani: pulsante e scelta per quelli già presenti. */
import { type ChangeEvent, useLayoutEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { formatMoment } from '../../shared/formatting.ts';
import type { Duplicate } from '../planImport.ts';
import { DASHBOARD_PATH } from '../routes.tsx';
import { useApp } from '../useApp.tsx';
import { Button } from './button.tsx';

export const LoadButton = ({ label }: { label: string }) => {
  const { planImport } = useApp();
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const load = async (e: ChangeEvent<HTMLInputElement>) => {
    const field = e.target;
    const file = field.files?.[0];
    field.value = '';
    if (file && (await planImport.load(file))) navigate(DASHBOARD_PATH);
  };
  return (
    <>
      {/* Il campo dei file non si può vestire da pulsante: resta nascosto e lo apre il pulsante. */}
      <input type="file" id="imp" ref={input} hidden accept=".json,application/json" onChange={load} />
      <Button icon="upload" onClick={() => input.current?.click()}>
        {label}
      </Button>
    </>
  );
};

const Comparison = ({ incoming, present }: Duplicate) => {
  const date = (at: number, other: number) =>
    `${at ? formatMoment(at) : 'mai modificato'}${at > other ? ' (più recente)' : ''}`;
  return (
    <li>
      <b>{present.idea.name || 'Progetto senza nome'}</b>
      <br />
      Nel file: {date(incoming.updatedAt, present.updatedAt)}
      <br />
      In questo browser: {date(present.updatedAt, incoming.updatedAt)}
      {present.chat.length > 0 && !incoming.chat.length && (
        <>
          <br />
          Il file non contiene la conversazione con il consulente: sostituendo la perdi.
        </>
      )}
    </li>
  );
};

export const ImportDialog = () => {
  const { planImport } = useApp();
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  const { duplicates } = planImport;
  const isOpen = duplicates.length > 0;
  useLayoutEffect(() => {
    if (isOpen) dialog.current?.showModal();
    else dialog.current?.close();
  }, [isOpen]);
  const choose = (whenPresent: 'replace' | 'keepBoth') => {
    planImport.choose(whenPresent);
    navigate(DASHBOARD_PATH);
  };
  return (
    <dialog ref={dialog} aria-labelledby="import-plan-title" onClose={planImport.cancel}>
      <h2 id="import-plan-title">
        {duplicates.length === 1 ? 'Questo progetto c’è già' : 'Questi progetti ci sono già'}
      </h2>
      <ul className="duplicates">
        {duplicates.map((d) => (
          <Comparison key={d.present.id} {...d} />
        ))}
      </ul>
      <div className="foot">
        <button type="button" className="btn" onClick={planImport.cancel}>
          Annulla
        </button>
        <button type="button" className="btn" onClick={() => choose('keepBoth')}>
          Tieni entrambi
        </button>
        <button type="button" className="btn danger" onClick={() => choose('replace')}>
          Sostituisci
        </button>
      </div>
    </dialog>
  );
};
