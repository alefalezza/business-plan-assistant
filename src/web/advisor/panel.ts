/* Pannello del consulente IA: conversazione, azioni guidate e proposte da accettare. */
import { html, nothing } from 'lit-html';
import { live } from 'lit-html/directives/live.js';
import type { ChatMessage } from '../../shared/schema/plan.ts';
import { proposableField } from '../../shared/schema/proposableFields.ts';
import type { Proposal } from '../../shared/schema/proposals.ts';
import { fieldsOf, SECTIONS } from '../../shared/schema/sections.ts';
import type { App } from '../app.ts';
import { actionButtons } from '../components/common.ts';
import type { Conversation } from './conversation.ts';
import { settingsView } from './settingsView.ts';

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

const card = (conversation: Conversation, p: Proposal) =>
  html`<div class="card ${p.status ? 'done' : ''}">
    <b>${proposalTitle(p)}</b>
    <dl>
      ${proposalValues(p).map(({ label, value }) => html`<dt>${label}</dt><dd>${value}</dd>`)}
    </dl>
    ${p.reason ? html`<p>${p.reason}</p>` : nothing}
    ${
      p.status
        ? html`<span class="sev">${p.status === 'accepted' ? 'Inserita nel piano' : 'Scartata'}</span>`
        : html`<div class="chips">
            <button class="btn pri" @click=${() => conversation.accept([p])}>Inserisci</button>
            <button class="btn" @click=${() => conversation.reject(p)}>Scarta</button>
          </div>`
    }
  </div>`;

const proposals = (conversation: Conversation, { proposals }: ChatMessage) => {
  if (!proposals.length) return nothing;
  const waiting = proposals.filter((p) => !p.status);
  return html`<div class="proposals">
    ${proposals.map((p) => card(conversation, p))}
    ${
      waiting.length > 1
        ? html`<button class="btn" @click=${() => conversation.accept(waiting)}>
            Inserisci tutte (${waiting.length})
          </button>`
        : nothing
    }
  </div>`;
};

const sources = ({ sources }: ChatMessage) => {
  const safe = sources.filter((f) => /^https?:\/\//.test(f.url));
  if (!safe.length) return nothing;
  return html`<p class="sources">
    Fonti:
    ${safe.map(
      (f, i) =>
        html`${i ? ', ' : ''}<a href=${f.url} target="_blank" rel="noopener noreferrer">${f.title || f.url}</a>`,
    )}
  </p>`;
};

const message = (conversation: Conversation, m: ChatMessage) =>
  m.role === 'user'
    ? html`<div class="from-user">${m.text}</div>`
    : html`<div class="from-advisor">
        ${m.text ? html`<div class="text">${m.text}</div>` : nothing}${sources(m)}${proposals(conversation, m)}
      </div>`;

const consentRequest = ({ conversation, advisorSettings }: App) =>
  html`<div class="card" id="consent" role="group" aria-labelledby="consent-title">
    <b id="consent-title">Invio questa domanda?</b>
    <p class="from-user">${conversation.waiting?.text}</p>
    <p>${advisorSettings.provider?.destination} Te lo chiedo solo la prima volta.</p>
    <div class="chips">
      <button class="btn pri" @click=${() => conversation.answerConsent(true)}>Invia</button>
      <button class="btn" @click=${() => conversation.answerConsent(false)}>Non inviare</button>
    </div>
  </div>`;

const content = (app: App) => {
  const { store, conversation, advisorSettings } = app;
  if (advisorSettings.isOpen || !conversation.active) return settingsView(advisorSettings);
  const { chat } = store.plan;
  const { incoming } = conversation;
  return html`${
    chat.length
      ? chat.map((m) => message(conversation, m))
      : html`<p>
          Chiedi un consiglio, fatti intervistare o fatti proporre rischi, soluzioni e opportunità. Nulla entra
          nel piano senza il tuo sì.
        </p>`
  }
  ${
    incoming
      ? html`<div class="from-advisor">
          <div class="text">${incoming.text}</div>
          <p class="sev">${incoming.phase}</p>
        </div>`
      : nothing
  }
  ${conversation.notice ? html`<p class="advisor-notice" role="note">${conversation.notice}</p>` : nothing}
  ${conversation.waiting ? consentRequest(app) : nothing}`;
};

const form = ({ conversation, advisorSettings }: App) => {
  const { provider } = advisorSettings;
  const send = (e: Event) => {
    e.preventDefault();
    conversation.send();
  };
  const onEnter = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) send(e);
  };
  return html`<form id="advisor-form" @submit=${send}>
    <label for="question"
      >Scrivi al consulente<textarea
        id="question"
        rows="2"
        .value=${live(conversation.draft)}
        @input=${(e: Event) => conversation.write((e.target as HTMLTextAreaElement).value)}
        @keydown=${onEnter}
      ></textarea>
    </label>
    <div class="row">
      <label class="check" for="web" title=${provider?.canSearchWeb ? nothing : 'Disponibile solo con Claude'}
        ><input
          type="checkbox"
          id="web"
          ?disabled=${!provider?.canSearchWeb}
          .checked=${live(conversation.searchWeb && !!provider?.canSearchWeb)}
          @change=${(e: Event) => conversation.setSearchWeb((e.target as HTMLInputElement).checked)}
        />
        Cerca anche sul web</label
      >
      ${
        conversation.busy
          ? html`<button type="button" class="btn" id="stop" @click=${conversation.stop}>Ferma</button>`
          : html`<button class="btn pri" id="send">Invia</button>`
      }
    </div>
    <p id="advisor-model">
      Modello ${provider?.model}. ${provider?.destination}
    </p>
  </form>`;
};

export const advisorPanel = (app: App) => {
  const { conversation, advisorSettings } = app;
  const chatting = conversation.active && !advisorSettings.isOpen;
  const close = () => {
    conversation.show(false);
    document.getElementById('open-advisor')?.focus();
  };
  return html`<section id="advisor" aria-label="Consulente IA" ?hidden=${!conversation.isOpen}>
    <div class="panel-head">
      <h2>Consulente IA</h2>
      ${
        chatting
          ? html`<button class="btn" id="clear-chat" @click=${conversation.clear}>Svuota</button>
              <button class="btn" id="advisor-settings" @click=${() => advisorSettings.show(true)}>
                Impostazioni
              </button>`
          : nothing
      }
      <button class="btn" id="close-advisor" @click=${close}>Chiudi</button>
    </div>
    <div id="conversation" aria-live="polite">${conversation.isOpen ? content(app) : nothing}</div>
    <div id="advisor-actions" class="chips">
      ${chatting && !conversation.busy ? actionButtons(app) : nothing}
    </div>
    ${chatting ? form(app) : nothing}
  </section>`;
};

const BOTTOM_DISTANCE = 80;
/** Dopo il disegno riporta la conversazione in fondo, se la persona non stava rileggendo più su. */
export const followConversation = (draw: () => void) => {
  const conversation = () => document.getElementById('conversation');
  const before = conversation();
  const atBottom = !before || before.scrollHeight - before.scrollTop - before.clientHeight < BOTTOM_DISTANCE;
  draw();
  const after = conversation();
  if (atBottom && after) after.scrollTop = after.scrollHeight;
};
