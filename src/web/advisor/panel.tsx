/* Pannello del consulente IA: conversazione, azioni guidate e proposte da accettare. */
import { Fragment, type KeyboardEvent, type SyntheticEvent, useLayoutEffect, useRef } from 'react';
import type { ChatMessage } from '../../shared/schema/plan.ts';
import { proposableField } from '../../shared/schema/proposableFields.ts';
import type { Proposal } from '../../shared/schema/proposals.ts';
import { fieldsOf, SECTIONS } from '../../shared/schema/sections.ts';
import { ActionButtons } from '../components/common.tsx';
import { keyOf } from '../components/keyOf.ts';
import { useApp } from '../useApp.tsx';
import { SettingsView } from './settingsView.tsx';

const proposalTitle = (p: Proposal) => {
  if (p.section === 'field') return 'Compila un campo';
  const { name } = SECTIONS[p.section];
  return p.action === 'add' ? `Aggiungi ${name}: ${p.item.name}` : `Aggiorna ${name}: ${p.reference}`;
};

const proposalValues = (p: Proposal) => {
  if (p.section === 'field') return [{ label: proposableField(p.reference)?.label, value: p.item.value }];
  return fieldsOf(p.section)
    .filter(([key]) => key in p.item && !(key === 'name' && p.action === 'add'))
    .map(([key, field]) => {
      const value = p.item[key];
      const option = field.type === 'choice' && field.options.find((o) => o.value === value);
      return { label: field.label, value: option ? option.label : value };
    })
    .filter(({ value }) => value !== '');
};

const ProposalCard = ({ proposal: p }: { proposal: Proposal }) => {
  const { conversation } = useApp();
  return (
    <div className={`card ${p.status ? 'done' : ''}`}>
      <b>{proposalTitle(p)}</b>
      <dl>
        {proposalValues(p).map(({ label, value }) => (
          <Fragment key={label}>
            <dt>{label}</dt>
            <dd>{value == null ? '' : String(value)}</dd>
          </Fragment>
        ))}
      </dl>
      {p.reason && <p>{p.reason}</p>}
      {p.status ? (
        <span className="sev">{p.status === 'accepted' ? 'Inserita nel piano' : 'Scartata'}</span>
      ) : (
        <div className="chips">
          <button type="button" className="btn pri" onClick={() => conversation.accept([p])}>
            Inserisci
          </button>
          <button type="button" className="btn" onClick={() => conversation.reject(p)}>
            Scarta
          </button>
        </div>
      )}
    </div>
  );
};

const Proposals = ({ list }: { list: readonly Proposal[] }) => {
  const { conversation } = useApp();
  if (!list.length) return null;
  const waiting = list.filter((p) => !p.status);
  return (
    <div className="proposals">
      {list.map((p) => (
        <ProposalCard key={keyOf(p)} proposal={p} />
      ))}
      {waiting.length > 1 && (
        <button type="button" className="btn" onClick={() => conversation.accept(waiting)}>
          Inserisci tutte ({waiting.length})
        </button>
      )}
    </div>
  );
};

const Sources = ({ list }: { list: ChatMessage['sources'] }) => {
  const safe = list.filter((f) => /^https?:\/\//.test(f.url));
  if (!safe.length) return null;
  return (
    <p className="sources">
      Fonti:{' '}
      {safe.map((f, i) => (
        <Fragment key={f.url}>
          {i ? ', ' : ''}
          <a href={f.url} target="_blank" rel="noopener noreferrer">
            {f.title || f.url}
          </a>
        </Fragment>
      ))}
    </p>
  );
};

const Message = ({ message: m }: { message: ChatMessage }) =>
  m.role === 'user' ? (
    <div className="from-user">{m.text}</div>
  ) : (
    <div className="from-advisor">
      {m.text && <div className="text">{m.text}</div>}
      <Sources list={m.sources} />
      <Proposals list={m.proposals} />
    </div>
  );

const ConsentRequest = () => {
  const { conversation, advisorSettings } = useApp();
  return (
    // biome-ignore lint/a11y/useSemanticElements: un fieldset è per i campi di un modulo
    <div className="card" id="consent" role="group" aria-labelledby="consent-title">
      <b id="consent-title">Invio questa domanda?</b>
      <p className="from-user">{conversation.waiting?.text}</p>
      <p>{advisorSettings.provider?.destination} Te lo chiedo solo la prima volta.</p>
      <div className="chips">
        <button type="button" className="btn pri" onClick={() => conversation.answerConsent(true)}>
          Invia
        </button>
        <button type="button" className="btn" onClick={() => conversation.answerConsent(false)}>
          Non inviare
        </button>
      </div>
    </div>
  );
};

const Content = () => {
  const { store, conversation, advisorSettings } = useApp();
  if (advisorSettings.isOpen || !conversation.active) return <SettingsView />;
  const { chat } = store.plan;
  const { incoming } = conversation;
  return (
    <>
      {chat.length ? (
        chat.map((m) => <Message key={keyOf(m)} message={m} />)
      ) : (
        <p>
          Chiedi un consiglio, fatti intervistare o fatti proporre rischi, soluzioni e opportunità. Nulla
          entra nel piano senza il tuo sì.
        </p>
      )}
      {incoming && (
        <div className="from-advisor">
          <div className="text">{incoming.text}</div>
          <p className="sev">{incoming.phase}</p>
        </div>
      )}
      {conversation.notice && (
        <p className="advisor-notice" role="note">
          {conversation.notice}
        </p>
      )}
      {conversation.waiting && <ConsentRequest />}
    </>
  );
};

const QuestionForm = () => {
  const { conversation, advisorSettings } = useApp();
  const { provider } = advisorSettings;
  const canSearchWeb = !!provider?.canSearchWeb;
  const send = (e: SyntheticEvent) => {
    e.preventDefault();
    conversation.send();
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) send(e);
  };
  return (
    <form id="advisor-form" onSubmit={send}>
      <label htmlFor="question">
        Scrivi al consulente
        <textarea
          id="question"
          rows={2}
          value={conversation.draft}
          onChange={(e) => conversation.write(e.target.value)}
          onKeyDown={onKeyDown}
        />
      </label>
      <div className="row">
        <label
          className="check"
          htmlFor="web"
          title={canSearchWeb ? undefined : 'Disponibile solo con Claude'}
        >
          <input
            type="checkbox"
            id="web"
            disabled={!canSearchWeb}
            checked={conversation.searchWeb && canSearchWeb}
            onChange={(e) => conversation.setSearchWeb(e.target.checked)}
          />{' '}
          Cerca anche sul web
        </label>
        {conversation.busy ? (
          <button key="stop" type="button" className="btn" id="stop" onClick={conversation.stop}>
            Ferma
          </button>
        ) : (
          <button key="send" type="submit" className="btn pri" id="send">
            Invia
          </button>
        )}
      </div>
      <p id="advisor-model">
        Modello {provider?.model}. {provider?.destination}
      </p>
    </form>
  );
};

const BOTTOM_DISTANCE = 80;
/** Tiene la conversazione in fondo quando arriva altro testo, se la persona non sta rileggendo più su. */
const useFollowedScroll = () => {
  const element = useRef<HTMLDivElement>(null);
  const previousHeight = useRef(0);
  // Senza dipendenze: il testo in arrivo cambia dentro gli stessi oggetti.
  useLayoutEffect(() => {
    const el = element.current;
    if (!el) return;
    const wasAtBottom = previousHeight.current - el.scrollTop - el.clientHeight < BOTTOM_DISTANCE;
    if (wasAtBottom) el.scrollTop = el.scrollHeight;
    previousHeight.current = el.scrollHeight;
  });
  return element;
};

export const AdvisorPanel = () => {
  const { conversation, advisorSettings } = useApp();
  const conversationElement = useFollowedScroll();
  const chatting = conversation.active && !advisorSettings.isOpen;
  const close = () => {
    conversation.show(false);
    document.getElementById('open-advisor')?.focus();
  };
  return (
    <section id="advisor" aria-label="Consulente IA" hidden={!conversation.isOpen}>
      <div className="panel-head">
        <h2>Consulente IA</h2>
        {chatting && (
          <>
            <button type="button" className="btn" id="clear-chat" onClick={conversation.clear}>
              Svuota
            </button>
            <button
              type="button"
              className="btn"
              id="advisor-settings"
              onClick={() => advisorSettings.show(true)}
            >
              Impostazioni
            </button>
          </>
        )}
        <button type="button" className="btn" id="close-advisor" onClick={close}>
          Chiudi
        </button>
      </div>
      <div id="conversation" aria-live="polite" ref={conversationElement}>
        {conversation.isOpen && <Content />}
      </div>
      <div id="advisor-actions" className="chips">
        {chatting && !conversation.busy && <ActionButtons />}
      </div>
      {chatting && <QuestionForm />}
    </section>
  );
};
